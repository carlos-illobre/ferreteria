// The mock backend (ADR-0046): what api.ts exports, answered in memory for pnpm dev, the previews, the visual
// tests and the stores' tests.
import { pricingSettings } from "@domain/mocks/pricingSettings";
import { products } from "@domain/mocks/products";
import type { ProductData } from "../productData";
import { productFileOf } from "./productFiles";

// All that is known of a product; null when there is no such one.
export const getProductData = async (id: string): Promise<ProductData | null> => {
  const product = products.find((each) => each.id === id);
  if (!product) return null;
  return {
    file: productFileOf(product),
    settings: pricingSettings,
  };
};
