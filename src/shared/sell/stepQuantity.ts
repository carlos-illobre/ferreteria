// A sale line's quantity moved by one step of its unit (CU-09, RF-VE-07).
import type { SaleUnit } from "./types";

export interface QuantityStep {
  quantity: number;
  unit: SaleUnit | null;
  direction: 1 | -1;
}

// RF-VE-07: + and − move by the step of the unit (Administración); never below one step.
export const stepQuantity = (
  { quantity, unit, direction }: QuantityStep,
  steps: Record<SaleUnit, number>,
): number => {
  const step = unit ? steps[unit] : 1;
  return Math.max(step, Math.round((quantity + step * direction) * 10) / 10);
};
