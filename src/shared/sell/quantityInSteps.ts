// RF-VE-07, RF-VE-18: the quantity a line keeps when whoever is selling chooses another unit: the number there is, in the steps of the
// new one and never none: 1 un. → 1 kg, 0,3 kg → 1 un.
import { saleStepOf } from "./saleStepOf";
import type { Product, SaleUnit } from "./types";

export const quantityInSteps = (
  quantity: number,
  product: Pick<Product, "unit" | "saleStep">,
  unitSteps: Record<SaleUnit, number>,
): number => {
  const step = saleStepOf(product, unitSteps) ?? 1;
  return Math.round(Math.max(1, Math.round(quantity / step)) * step * 1000) / 1000;
};
