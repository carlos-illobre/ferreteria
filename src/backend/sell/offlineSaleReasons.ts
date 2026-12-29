// RF-SC-04, RF-SC-16 (ADR-0060 §5): why a person has to decide a sale that arrives, all together: who made it has no permission
// to charge today, or what a charge would refuse (a product not for sale any more, a customer who cannot buy on account).
import type { Kysely, Transaction } from "kysely";
import { permissionsOf } from "@modules/access/server/permissionsOf";
import type { Arrived } from "@modules/offline-queue/server/offlineSetup";
import { ownReasons } from "@modules/offline-queue/server/ownReasons";
import { accessSetup } from "@backend/app/access";
import type { Database } from "@backend/db/schema";
import { customerMayBuy } from "./customerMayBuy";
import { pricedLines } from "./pricedLines";
import { readOfflineSale } from "./readOfflineSale";
import { refusalOf } from "./refusalOf";

type Trx = Transaction<Database>;

const permissionReason = async (db: Kysely<Database>, userId: string): Promise<string | undefined> =>
  (await permissionsOf(db, userId, accessSetup)).has("sell.charge") ? undefined : "no_permission";

export const offlineSaleReasons = async (trx: Trx, { data, userId }: Arrived): Promise<string[]> => {
  const sale = readOfflineSale(data);
  if (!sale) return [ownReasons.malformed];
  const found = [
    await permissionReason(trx, userId),
    await refusalOf(pricedLines(trx, sale.lines)),
    await refusalOf(customerMayBuy(trx, sale)),
  ];
  return found.filter((reason) => reason !== undefined);
};
