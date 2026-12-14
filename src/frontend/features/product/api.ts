import { devCase } from "@lib/dev/devCase";
import type { CameraSample } from "@domain/CameraSample/CameraSample";
import { cameraSample } from "@domain/mocks/cameraSample";
import { linkedPhoneOwner } from "@domain/mocks/linkedPhoneOwner";
import { pricingSettings } from "@domain/mocks/pricingSettings";
import { products } from "@domain/mocks/products";
import { unknownBarcode } from "@domain/mocks/unknownBarcode";
import type { ProductFile, ProductStatus } from "@shared/catalog/types";
import type { PricingSettings, Product } from "@shared/sell/types";
import { productFileOf } from "./mocks/productFiles";

export interface ProductData {
  file: ProductFile;
  settings: PricingSettings;
  phoneOwner: string | null;
}

// ?case= (development only) picks the state of each case of the mockup's «Estados» panel.
const cases: Record<string, ProductStatus> = {
  disc: "discontinued",
  prov: "provisional",
  nosale: "notForSale",
};

const withCase = (file: ProductFile): ProductFile => {
  const status = cases[devCase() ?? ""];
  return status ? { ...file, status } : file;
};

// Mock data until the backend exists: all that is known of a product; null when there is no such one.
export const getProductData = async (id: string): Promise<ProductData | null> => {
  const product = products.find((each) => each.id === id);
  if (!product) return null;
  return { file: withCase(productFileOf(product)), settings: pricingSettings, phoneOwner: linkedPhoneOwner };
};

// A new barcode reads the code no product has; a photo, the product itself.
export const getProductSample = (product: Product): CameraSample => cameraSample(product, unknownBarcode);
