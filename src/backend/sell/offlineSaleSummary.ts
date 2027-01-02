// RF-SC-16: how a sale that waits for a review reads: how many products, for how much and how it was paid; who bought it,
// and each one, with its name of today, how many and for how much.
import type { Selectable, Transaction } from "kysely";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import type { OfflineSummary } from "@backend/app/appOfflineKind";
import type { Database } from "@backend/db/schema";
import { paymentMethodNames } from "@shared/sell/paymentMethodNames";
import { readOfflineSale, type OfflineSale } from "./readOfflineSale";

// The rest is told as how many.
const shown = 20;

type Named = Pick<Selectable<Database["product"]>, "name" | "unit" | "unit_content_milli">;

const productsOf = async (trx: Transaction<Database>, ids: string[]): Promise<Map<string, Named>> => {
  const rows = await trx
    .selectFrom("product")
    .select(["id", "name", "unit", "unit_content_milli"])
    .where("id", "in", ids)
    .execute();
  return new Map(rows.map(({ id, ...product }) => [id, product]));
};

const gone: Named = { name: "Un producto que ya no está", unit: null, unit_content_milli: null };

// «2 un. · $ 5.000», in the unit it was sold in (RF-VE-18); by an app that did not say it, what the list says.
const amountText = (
  { quantity, unitPrice, unit }: OfflineSale["lines"][number],
  { unit: listed, unit_content_milli: content }: Named,
): string => {
  const own = unit ?? (content === null ? listed : null) ?? "un.";
  return `${formatDecimal(quantity)} ${own} · ${formatMoney(quantity * unitPrice)}`;
};

const customerFact = async (trx: Transaction<Database>, id: string | null): Promise<[string, string][]> => {
  if (id === null) return [];
  const customer = await trx.selectFrom("customer").select("name").where("id", "=", id).executeTakeFirst();
  return [["Cliente", customer?.name ?? "Uno que ya no está"]];
};

const productsText = (count: number): string => (count === 1 ? "1 producto" : `${count} productos`);

const factsOf = async (
  trx: Transaction<Database>,
  all: OfflineSale["lines"],
): Promise<[string, string][]> => {
  const lines = all.slice(0, shown);
  const products = await productsOf(
    trx,
    lines.map(({ productId }) => productId),
  );
  const facts = lines.map((line): [string, string] => {
    const product = products.get(line.productId) ?? gone;
    return [product.name, amountText(line, product)];
  });
  const rest = all.length - lines.length;
  return rest > 0 ? [...facts, ["Y además", productsText(rest)]] : facts;
};

export const offlineSaleSummary = async (
  trx: Transaction<Database>,
  data: unknown,
): Promise<OfflineSummary | null> => {
  const sale = readOfflineSale(data);
  if (!sale) return null;
  const { lines, total, paymentMethod, customerId } = sale;
  return {
    subject: [productsText(lines.length), formatMoney(total), paymentMethodNames[paymentMethod]].join(" · "),
    facts: [...(await customerFact(trx, customerId)), ...(await factsOf(trx, lines))],
  };
};
