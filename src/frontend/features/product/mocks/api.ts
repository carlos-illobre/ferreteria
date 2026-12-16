// The mock backend (ADR-0046): api.ts re-exports it until its slice connects it, with these same exports.
import type { CameraSample } from "@domain/CameraSample/CameraSample";
import { productSample } from "@domain/mocks/cameraSample";
import { linkedPhoneOwner } from "@domain/mocks/linkedPhoneOwner";
import { pricingSettings } from "@domain/mocks/pricingSettings";
import { products } from "@domain/mocks/products";
import type { ProductFile } from "@shared/catalog/types";
import type { PricingSettings, Product } from "@shared/sell/types";
import { productFileOf } from "./productFiles";

export interface ProductData {
  file: ProductFile;
  settings: PricingSettings;
  phoneOwner: string | null;
}

// Mock data until the backend exists: all that is known of a product; null when there is no such one.
export const getProductData = async (id: string): Promise<ProductData | null> => {
  const product = products.find((each) => each.id === id);
  if (!product) return null;
  return {
    file: productFileOf(product),
    settings: pricingSettings,
    phoneOwner: linkedPhoneOwner,
  };
};

// A new barcode reads the code no product has; a photo, the product itself.
export const getProductSample = (product: Product): CameraSample => productSample(product);
