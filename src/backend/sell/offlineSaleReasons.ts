// RF-SC-04, RF-SC-16 (ADR-0060 §5): why a person has to decide a sale that arrives, all together: who made it has no permission
// to charge today, or what a charge would refuse (a product not for sale any more, a customer who cannot buy on account).
import type { Kysely, Transaction } from "kysely";
import { permissionsOf } from "@modules/access/server/permissionsOf";
import type { Arrived } from "@modules/offline-queue/server/offlineSetup";
import { ownReasons } from "@modules/offline-queue/server/ownReasons";
import { accessSetup } from "@backend/app/access";
import { sellProducts, type SellProduct } from "@backend/app/sellProducts";
import { soldByOf } from "@backend/app/soldByOf";
import type { Database } from "@backend/db/schema";
import { lineUnitPrice } from "@shared/sell/lineUnitPrice";
import type { ChargeLine } from "@shared/sell/types";
import { customerMayBuy } from "./customerMayBuy";
import { readOfflineSale } from "./readOfflineSale";
import { refusalOf } from "./refusalOf";

type Trx = Transaction<Database>;

const permissionReason = async (db: Kysely<Database>, userId: string): Promise<string | undefined> =>
  (await permissionsOf(db, userId, accessSetup)).has("sell.charge") ? undefined : "no_permission";

const knownIds = async (trx: Trx, ids: string[]): Promise<string[]> => {
  const rows = await trx.selectFrom("product").select("id").where("id", "in", ids).execute();
  return rows.map(({ id }) => id);
};

const lineReasons = async (
  trx: Trx,
  line: ChargeLine,
  product: SellProduct | undefined,
): Promise<string[]> => {
  if (!product) return ["product_not_found"];
  const unitRefusal = await refusalOf(soldByOf(trx, product, line.unit));
  return [
    ...(unitRefusal === undefined ? [] : [unitRefusal]),
    ...(product.status === "notForSale" ? ["not_for_sale"] : []),
    ...(lineUnitPrice(line, product) === null ? ["line_without_price"] : []),
  ];
};

// Of every product, not only the first one that fails.
const productReasons = async (trx: Trx, lines: ChargeLine[]): Promise<string[]> => {
  const known = await knownIds(trx, [...new Set(lines.map(({ productId }) => productId))]);
  const products = known.length ? await sellProducts(trx, known, { isAnyStatus: true }) : new Map();
  const reasons: string[] = [];
  for (const line of lines) reasons.push(...(await lineReasons(trx, line, products.get(line.productId))));
  return reasons;
};

export const offlineSaleReasons = async (trx: Trx, { data, userId }: Arrived): Promise<string[]> => {
  const sale = readOfflineSale(data);
  if (!sale) return [ownReasons.malformed];
  const found = [
    await permissionReason(trx, userId),
    ...(await productReasons(trx, sale.lines)),
    await refusalOf(customerMayBuy(trx, sale)),
  ];
  return [...new Set(found.filter((reason) => reason !== undefined))];
};
