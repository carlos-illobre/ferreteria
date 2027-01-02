// RF-PR-05, RF-VE-18: a price typed by hand when the product was sold by another unit, per unit of now: $ 50.000 the bag of 25 kg is
// $ 2.000 the kilo.
import { productUnits } from "./productUnits";
import type { ManualPriceRecord, SoldBy } from "./types";

export const manualPriceIn = (
  { unit, content, price, ...typed }: ManualPriceRecord,
  product: SoldBy,
): ManualPriceRecord => ({
  ...typed,
  price: price / productUnits({ unit, content }, product),
  ...(typeof product.content === "number" ? { unit: product.unit, content: product.content } : {}),
});
