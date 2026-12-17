// RF-VE-07, ADR-0029 §1: the step a product is sold and counted by: its own, else its unit's default from
// Administración; null: it is sold by whole units.
import type { Product, SaleUnit } from "./types";

export const saleStepOf = (
  { unit, saleStep }: Pick<Product, "unit" | "saleStep">,
  unitSteps: Record<SaleUnit, number>,
): number | null => (unit === null ? null : (saleStep ?? unitSteps[unit]));
