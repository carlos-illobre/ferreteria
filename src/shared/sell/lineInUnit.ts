// RF-VE-18, CU-09: a line of the sale in progress once its product is sold by another unit, chosen on another screen: the same goods for the
// same money (a bag of 25 kg, 25 kg). The same line while the unit is the same.
import { productUnits } from "./productUnits";
import type { SaleLine, SoldBy } from "./types";

// Written as the list says, it carries nothing.
const unitOf = ({ unit, content }: SoldBy): SoldBy =>
  typeof content === "number" ? { unit, content } : { unit: undefined, content: undefined };

const isInIt = (line: SaleLine, product: SoldBy): boolean =>
  (line.content ?? null) === (product.content ?? null) &&
  (typeof line.content !== "number" || line.unit === product.unit);

export const lineInUnit = (line: SaleLine, product: SoldBy): SaleLine => {
  if (isInIt(line, product)) return line;
  const times = productUnits(line, product);
  return {
    ...line,
    ...unitOf(product),
    quantity: Math.max(0.001, Math.round(line.quantity * times * 1000) / 1000),
    manualPrice: line.manualPrice === null ? null : line.manualPrice / times,
  };
};
