// RF-PR-06: what the lines of a sale add up to, before the surcharge and the rounding.
import { sumBy } from "@shared/arrays/sumBy";
import type { PricedLine } from "./pricedLines";

export const subtotalOf = (priced: PricedLine[]): number =>
  sumBy(priced, ({ unitPrice, line }) => unitPrice * line.quantity);
