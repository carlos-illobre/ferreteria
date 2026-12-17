// The mock backend (ADR-0046): what api.ts exports, answered in memory for pnpm dev, the previews, the visual
// tests and the stores' tests. The products are the device's catalog (domain/DeviceCatalog, its own mocks).
import { linkedPhoneOwner } from "@domain/mocks/linkedPhoneOwner";
import { pricingSettings } from "@domain/mocks/pricingSettings";
import { suppliers } from "@domain/mocks/suppliers";
import type { CatalogSaved } from "@shared/catalog/types";
import type { CatalogData } from "../catalogData";

export const getCatalogData = async (): Promise<CatalogData> => ({
  suppliers,
  total: 7005,
  settings: pricingSettings,
  phoneOwner: linkedPhoneOwner,
  query: "",
  supplier: null,
  openId: "p3",
});

// RF-PR-02: the backend remembers the % chosen for the product.
export const saveMarkup: (productId: string, markup: number) => Promise<CatalogSaved> = async () => ({
  version: 1,
});

// RF-VE-10: the backend keeps the product's new barcode.
export const saveBarcode: (
  productId: string,
  barcode: string | null,
) => Promise<CatalogSaved> = async () => ({
  version: 1,
});

// RF-IN-11: the image of a photo address.
export const getPhoto: (photoUrl: string) => Promise<Blob> = async () => new Blob();

// RF-IN-11: the backend keeps the product's new photo.
export const savePhoto: (productId: string, photo: Blob | null) => Promise<CatalogSaved> = async () => ({
  version: 1,
});
