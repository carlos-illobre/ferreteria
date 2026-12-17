// A sale line's quantity moved by one step of its product (CU-09, RF-VE-07).
import { saleStepOf } from "./saleStepOf";
import type { Product, SaleUnit } from "./types";

export interface QuantityStep {
  quantity: number;
  product: Pick<Product, "unit" | "saleStep">;
  direction: 1 | -1;
}

// RF-VE-07: + and − move by the product's step (saleStepOf), or by one; never below one step. Rounded to the
// thousandth the stock keeps (ADR-0023), so 0,1 + 0,2 gives 0,3.
export const stepQuantity = (
  { quantity, product, direction }: QuantityStep,
  unitSteps: Record<SaleUnit, number>,
): number => {
  const step = saleStepOf(product, unitSteps) ?? 1;
  return Math.max(step, Math.round((quantity + step * direction) * 1000) / 1000);
};
