// The mock backend (ADR-0046): api.ts re-exports it until its slice connects it, with these same exports.
import type { CameraSample } from "@domain/CameraSample/CameraSample";
import { productSample, scanSample } from "@domain/mocks/cameraSample";
import { linkedPhoneOwner } from "@domain/mocks/linkedPhoneOwner";
import { pricingSettings } from "@domain/mocks/pricingSettings";
import { products } from "@domain/mocks/products";
import { suppliers } from "@domain/mocks/suppliers";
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

// Mock data until the backend exists: the products of the lists and what pricing them needs.
export const getCatalogData = async (): Promise<CatalogData> => ({
  products,
  suppliers,
  total: 7005,
  settings: pricingSettings,
  phoneOwner: linkedPhoneOwner,
  query: "",
  supplier: null,
  openId: "p3",
});

// The simulated camera: scanning reads the silicone (p6).
export const getScanSample = (all: Product[]): CameraSample =>
  scanSample(all.find(({ id }) => id === "p6") as Product);

// Updating a product's barcode reads a new code; its photo, the product itself.
export const getProductSample = (product: Product): CameraSample => productSample(product);

// The backend stores the product's new barcode or photo.
export const saveProduct = async (product: Product): Promise<Product> => product;
