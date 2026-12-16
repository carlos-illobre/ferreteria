// Whether a count of a counted product differs from its stock (CU-11, RF-IN-05).
import type { Product } from "../sell/types";

// RF-IN-05: counting a product already counted, a quantity other than its stock is an anomaly.
export const isCountDifferent = (product: Product, quantity: number | null): boolean =>
  product.isCounted && quantity !== null && quantity !== product.stock;
