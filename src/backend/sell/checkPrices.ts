// RF-PR-13, ADR-0029 §6: before charging, the server says which products the device priced with old data; it
// writes nothing. The device shows those lines' old price struck through and the seller taps «Cobrar» again.
// With every price right, it signs them: the charge sent 5 s later is recorded at them (ADR-0027 §3).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { listedPriceOf } from "@shared/sell/listedPriceOf";
import { listPrices } from "@shared/sell/listPrices";
import type { CheckPrices, PriceCheck, PriceFacts } from "@shared/sell/types";
import { isPriceChanged, pricedLines } from "./pricedLines";
import { approvePrices } from "./priceApproval";

// Per unit of the line, as the device has the product (RF-VE-18).
const factsOf = ({ id, listIncludesVat, vatRate, lastOrderDiscount, ...facts }: PriceFacts): PriceFacts => ({
  id,
  ...listPrices(listedPriceOf(facts), facts.content ?? null),
  listIncludesVat,
  vatRate,
  lastOrderDiscount,
});

export const checkPrices = async (
  db: Kysely<Database>,
  now: Date,
  { lines }: CheckPrices,
): Promise<PriceCheck> => {
  const changed = (await pricedLines(db, lines)).filter(isPriceChanged);
  const products = new Map(changed.map(({ product }) => [product.id, factsOf(product)]));
  return { newPrices: [...products.values()], approval: changed.length ? null : approvePrices(lines, now) };
};
