// RF-VE-18, ADR-0023 §8: how many of a product's units of now each one of a quantity written before is: a bag is 25 kg, a kilo
// 1/25 of a bag; 1 in the same unit.
import { contentFor } from "./contentFor";
import type { SoldBy } from "./types";

export const productUnits = (written: SoldBy, product: SoldBy): number =>
  (product.content ?? 1) / (contentFor(written, product) ?? 1);
