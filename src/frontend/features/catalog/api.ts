import { devCase } from "@lib/dev/devCase";
import type { CameraSample } from "@domain/CameraSample/CameraSample";
import { cameraSample } from "@domain/mocks/cameraSample";
import { linkedPhoneOwner } from "@domain/mocks/linkedPhoneOwner";
import { pricingSettings } from "@domain/mocks/pricingSettings";
import { products } from "@domain/mocks/products";
import { suppliers } from "@domain/mocks/suppliers";
import { unknownBarcode } from "@domain/mocks/unknownBarcode";
import type { PricingSettings, Product } from "@shared/sell/types";

export interface CatalogData {
  products: Product[];
  suppliers: string[];
  // How many products all the lists have (the screen shows a page of them).
  total: number;
  settings: PricingSettings;
  phoneOwner: string | null;
  // What the screen opens with: the search, the supplier and the product in sight.
  query: string;
  supplier: string | null;
  openId: string | null;
}

// ?case=empty (development only) is the «Sin resultados» case of the mockup's «Estados» panel;
// ?sup=ERPA opens filtered by a supplier, as the mockup's parameter.
const supplierOf = (): string | null => {
  const supplier = devCase("sup");
  return supplier && supplier !== "all" ? supplier : null;
};

// Mock data until the backend exists: the products of the lists and what pricing them needs.
export const getCatalogData = async (): Promise<CatalogData> => ({
  products,
  suppliers,
  total: 7005,
  settings: pricingSettings,
  phoneOwner: linkedPhoneOwner,
  query: devCase() === "empty" ? "llave francesa 12" : "",
  supplier: supplierOf(),
  openId: "p3",
});

// The simulated camera: scanning reads the silicone of the mockup (p6), or, with ?code=unknown (the
// «Escaneo» state of the mockup), a code no product has.
export const getScanSample = (all: Product[]): CameraSample => {
  const silicone = all.find(({ id }) => id === "p6") as Product;
  return cameraSample(silicone, devCase("code") === "unknown" ? unknownBarcode : undefined);
};

// Updating a product's barcode reads a new code; its photo, the product itself.
export const getProductSample = (product: Product): CameraSample => cameraSample(product, unknownBarcode);

// The backend stores the product's new barcode or photo.
export const saveProduct = async (product: Product): Promise<Product> => product;
