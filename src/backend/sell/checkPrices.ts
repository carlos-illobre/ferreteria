// RF-PR-13, ADR-0029 §6: before charging, the server says which products the device priced with old data; it
// writes nothing. The device shows those lines' old price struck through and the seller taps «Cobrar» again.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { CheckPrices, PriceCheck, PriceFacts } from "@shared/sell/types";
import { isPriceChanged, pricedLines } from "./pricedLines";

const factsOf = ({ id, listPrice, listIncludesVat, vatRate, lastOrderDiscount }: PriceFacts): PriceFacts => ({
  id,
  listPrice,
  listIncludesVat,
  vatRate,
  lastOrderDiscount,
});

export const checkPrices = async (db: Kysely<Database>, { lines }: CheckPrices): Promise<PriceCheck> => {
  const changed = (await pricedLines(db, lines)).filter(isPriceChanged);
  const products = new Map(changed.map(({ product }) => [product.id, factsOf(product)]));
  return { newPrices: [...products.values()] };
};
