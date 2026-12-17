// The mock backend (ADR-0046): what api.ts exports, answered in memory for pnpm dev, the previews, the visual
// tests and the stores' tests.
import { linkedPhoneOwner } from "@domain/mocks/linkedPhoneOwner";
import { pricingSettings } from "@domain/mocks/pricingSettings";
import { products } from "@domain/mocks/products";
import type { CatalogSaved, StockPlace, WriteOff } from "@shared/catalog/types";
import type { ProductData } from "../productData";
import { productFileOf } from "./productFiles";

// All that is known of a product; null when there is no such one.
export const getProductData = async (id: string): Promise<ProductData | null> => {
  const product = products.find((each) => each.id === id);
  if (!product) return null;
  return {
    file: productFileOf(product),
    settings: pricingSettings,
    phoneOwner: linkedPhoneOwner,
  };
};

// RF-IN-06, RF-IN-07: the backend keeps where it is and its minimum.
export const saveStockPlace = async (_productId: string, place: StockPlace): Promise<StockPlace> => place;

// RF-IN-08: the backend takes the units out of the stock.
export const saveWriteOff: (writeOff: WriteOff, key: string) => Promise<CatalogSaved> = async () => ({
  version: 1,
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
