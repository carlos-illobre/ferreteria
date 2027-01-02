// The mock backend (ADR-0046): what productEditsApi.ts exports, answered in memory for pnpm dev, the previews, the
// visual tests and the stores' tests.
import type { BarcodeSaved, CatalogSaved, StockPlace, WriteOff } from "@shared/catalog/types";
import type { SaleUnit } from "@shared/sell/types";
import type { ChosenUnit } from "@shared/sell/unitPatch";

// RF-VE-10: the backend keeps the product's new barcode.
export const saveBarcode: (
  productId: string,
  barcode: string | null,
) => Promise<BarcodeSaved> = async () => ({
  version: 1,
  wasRemoved: false,
});

// RF-VE-10: the backend takes one code off the product, or puts it back.
export const saveBarcodeRemoved: (
  productId: string,
  code: string,
  isRemoved: boolean,
) => Promise<CatalogSaved> = async () => ({
  version: 1,
});

// RF-IN-11: the image of a photo address.
export const getPhoto: (photoUrl: string) => Promise<Blob> = async () => new Blob();

// RF-IN-11: the backend keeps the product's new photo.
export const savePhoto: (productId: string, photo: Blob | null) => Promise<CatalogSaved> = async () => ({
  version: 1,
});

// RF-PR-02: the backend remembers the % chosen for the product.
export const saveMarkup: (productId: string, markup: number) => Promise<CatalogSaved> = async () => ({
  version: 1,
});

// RF-IN-06, RF-IN-07: the backend keeps where it is and its minimum.
export const saveStockPlace: (
  productId: string,
  place: StockPlace,
  unit: SaleUnit | null,
) => Promise<StockPlace> = async (_productId, place) => place;

// RF-VE-18: the backend keeps what it is sold by.
export const saveSaleUnit: (productId: string, chosen: ChosenUnit) => Promise<CatalogSaved> = async () => ({
  version: 1,
});

// RF-IN-08: the backend takes the units out of the stock.
export const saveWriteOff: (writeOff: WriteOff, key: string) => Promise<CatalogSaved> = async () => ({
  version: 1,
});
