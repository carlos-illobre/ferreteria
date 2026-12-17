// Whether a count of a counted product differs from its stock enough to be an anomaly (CU-11, RF-IN-05, RF-AN-03).
import type { Product } from "../sell/types";

// RF-IN-05: counting a product already counted, a quantity other than its stock is an anomaly when the
// difference reaches the threshold of Administración (RF-AN-03, in the product's unit).
export const isCountDifferent = (
  { stock, isCounted }: Pick<Product, "stock" | "isCounted">,
  quantity: number | null,
  threshold: number,
): boolean => {
  if (!isCounted || quantity === null || quantity === stock) return false;
  // A counted product always has its stock.
  return Math.abs(quantity - Number(stock)) >= threshold;
};
