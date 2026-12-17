// CU-06 CU-07 CU-08: the store of a product's own screen.
import { signal, type Signal } from "@preact/signals";
import type { ProductFile } from "@shared/catalog/types";
import type { ProductData } from "./productData";

// The months the price history shows.
export type HistorySpan = 6 | 12;

// The product's own screen (its «ficha»).
export interface ProductRecord {
  data: ProductData;
  file: Signal<ProductFile>;
  // RF-PR-02: the markup of its last sale, until another is chosen.
  markup: Signal<number | null>;
  span: Signal<HistorySpan>;
  isPlacing: Signal<boolean>;
  isWritingOff: Signal<boolean>;
  isAssociating: Signal<boolean>;
  isTakingPhoto: Signal<boolean>;
}

export const createProductRecord = (data: ProductData): ProductRecord => ({
  data,
  file: signal(data.file),
  markup: signal(data.file.product.lastMarkup),
  span: signal<HistorySpan>(6),
  isPlacing: signal(false),
  isWritingOff: signal(false),
  isAssociating: signal(false),
  isTakingPhoto: signal(false),
});
