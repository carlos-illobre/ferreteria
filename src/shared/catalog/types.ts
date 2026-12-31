// What Productos and a product's own screen exchange with the backend (CU-06, CU-07, CU-08).
import type { InferOutput } from "valibot";
import type { Product } from "../sell/types";
import type {
  askProductPhotoSchema,
  forwardProductPhotoSchema,
  removeBarcodeSchema,
  saveBarcodeSchema,
  savePhotoSchema,
} from "./schemas";

// Discontinued: its supplier took it out of the list; provisional: it came in a delivery note and is
// in no list yet (RF-CO-08); not for sale: a symbolic price in the list (RF-LP-14).
export type ProductStatus = "listed" | "discontinued" | "provisional" | "notForSale";

// Where it is in the shop and under how many units it is suggested for the next order (RF-IN-06,
// RF-IN-07). Both optional.
export interface StockPlace {
  location: string | null;
  minStock: number | null;
}

export interface ProductBarcode {
  code: string;
  // From the supplier's list, or associated by scanning it (RF-VE-10).
  isFromList: boolean;
}

// The supplier's list price without VAT at the end of a month (RF-LP-07).
export interface MonthPrice {
  month: string;
  price: number;
}

// Everything known of a product, for its own screen (P-03).
export interface ProductFile extends StockPlace {
  product: Product;
  // The name the screen is titled with («Llave ajustable 6″ Bulit»).
  shortName: string;
  status: ProductStatus;
  // When it was last counted («05/12, 10:12»); null while it was never counted.
  countedAt: string | null;
  // The sheet of the supplier's file the product comes from.
  listSheet: string | null;
  // The last twelve months, oldest first.
  priceHistory: MonthPrice[];
  barcodes: ProductBarcode[];
}

// Units taken out of the stock, always with a reason (RF-IN-08, RF-IN-12).
export interface WriteOff {
  productId: string;
  quantity: number;
  reason: string;
}

export type SaveBarcode = InferOutput<typeof saveBarcodeSchema>;
export type RemoveBarcode = InferOutput<typeof removeBarcodeSchema>;
export type SavePhoto = InferOutput<typeof savePhotoSchema>;
export type AskProductPhoto = InferOutput<typeof askProductPhotoSchema>;
export type ForwardProductPhoto = InferOutput<typeof forwardProductPhotoSchema>;

// The compact row every device keeps of each product (ADR-0029 §1): what the finders search and price with.
export interface CatalogRow extends Product {
  // Name, brand, code and presentation folded with foldSearchText (ADR-0022 §4).
  searchText: string;
  // Every barcode of the product: the list's and the associated one (RF-VE-10).
  barcodes: string[];
  status: ProductStatus;
  // ADR-0026 §1: the small photo, for lists.
  thumbUrl: string | null;
}

// RF-VE-14, ADR-0029 §8: the products from the one that sells most, without how much. The mark is of what the list says:
// the device sends it, and gets the list again only when it is another.
export interface BestSellers {
  mark: string;
  ids: string[];
}

// ADR-0029 §2: what changed after a version: rows to put and ids to drop (a provisional product once linked).
export interface CatalogChanges {
  // ADR-0029 §4: the database that answers; another than the one the device kept: its rows are of no use.
  databaseId: string;
  version: number;
  rows: CatalogRow[];
  deletedIds: string[];
  // Only when they are not the ones the device has.
  bestSellers?: BestSellers;
}

// ADR-0029 §4: the whole catalog, downloaded gzipped the first time.
export interface FullCatalog {
  databaseId: string;
  version: number;
  rows: CatalogRow[];
  bestSellers?: BestSellers;
}

// What Productos needs besides the rows (RF-LP-08, RF-PR-02): every supplier, with products or not, and the
// markups offered.
export interface CatalogScreenData {
  suppliers: string[];
  markups: number[];
}

// A barcode associated: whether it had been taken off the product, which «Deshacer» does again (RF-VE-10).
export interface BarcodeSaved extends CatalogSaved {
  wasRemoved: boolean;
}

// An edit saved: the catalog version it left.
export interface CatalogSaved {
  version: number;
}
