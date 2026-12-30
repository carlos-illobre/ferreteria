// CU-09 RF-VE-07: the quantity of a line as it is written: how many of its product's steps («100 g sí, 78 g no»), or whole
// units. null: it is not one (yet).
import { parseDecimal } from "@modules/es-ar/shared/parseDecimal";
import { saleStepOf } from "./saleStepOf";
import type { Product, SaleUnit } from "./types";

const largest = 1e6;
const written = /^\d+([.,]\d{0,3})?$/;
const isInRange = (value: number): boolean => value > 0 && value <= largest;
const milli = (value: number): number => Math.round(value * 1000);

export const typedQuantity = (
  text: string,
  product: Pick<Product, "unit" | "saleStep">,
  unitSteps: Record<SaleUnit, number>,
): number | null => {
  const value = written.test(text.trim()) ? (parseDecimal(text) as number) : 0;
  const isSold = milli(value) % milli(saleStepOf(product, unitSteps) ?? 1) === 0;
  return isSold && isInRange(value) ? value : null;
};
