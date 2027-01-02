// The quantity being returned of a sold line (CU-10, RF-VE-08).
import type { SaleUnit } from "../sell/types";

export interface ReturnStep {
  // What is being returned now and what was sold.
  quantity: number;
  sold: number;
  unit: SaleUnit | null;
  direction: 1 | -1;
}

// RF-VE-08: + and − move by the unit's step, from none up to all that was sold.
export const returnQuantity = (
  { quantity, sold, unit, direction }: ReturnStep,
  steps: Record<SaleUnit, number>,
): number => {
  const step = unit ? steps[unit] : 1;
  return Math.min(sold, Math.max(0, Math.round((quantity + step * direction) * 1000) / 1000));
};
