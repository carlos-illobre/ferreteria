// RF-SC-16: how a sale that waits for a review reads: how many products, for how much and how it was paid; and each one, with
// its name of today.
import type { Transaction } from "kysely";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import type { OfflineSummary } from "@backend/app/appOfflineKind";
import type { Database } from "@backend/db/schema";
import { paymentMethodNames } from "@shared/sell/paymentMethodNames";
import { readOfflineSale, type OfflineSale } from "./readOfflineSale";

// The rest is told as how many.
const shown = 20;

const namesOf = async (trx: Transaction<Database>, ids: string[]): Promise<Map<string, string>> => {
  const rows = await trx.selectFrom("product").select(["id", "name"]).where("id", "in", ids).execute();
  return new Map(rows.map(({ id, name }) => [id, name]));
};

const productsText = (count: number): string => (count === 1 ? "1 producto" : `${count} productos`);

const factsOf = async (
  trx: Transaction<Database>,
  all: OfflineSale["lines"],
): Promise<[string, string][]> => {
  const lines = all.slice(0, shown);
  const names = await namesOf(
    trx,
    lines.map(({ productId }) => productId),
  );
  const facts = lines.map(({ productId, quantity, unitPrice }): [string, string] => [
    names.get(productId) ?? "Un producto que ya no está",
    formatMoney(quantity * unitPrice),
  ]);
  const rest = all.length - lines.length;
  return rest > 0 ? [...facts, ["Y además", productsText(rest)]] : facts;
};

export const offlineSaleSummary = async (
  trx: Transaction<Database>,
  data: unknown,
): Promise<OfflineSummary | null> => {
  const sale = readOfflineSale(data);
  if (!sale) return null;
  const { lines, total, paymentMethod } = sale;
  return {
    subject: [productsText(lines.length), formatMoney(total), paymentMethodNames[paymentMethod]].join(" · "),
    facts: await factsOf(trx, lines),
  };
};
