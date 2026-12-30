// RF-VE-10: every code a product is scanned by: a catalog row's, the one shown first; elsewhere, only the one shown.
import type { Product } from "@shared/sell/types";

export const codesOf = (product: Product & { barcodes?: string[] }): string[] =>
  product.barcodes ?? (product.barcode === null ? [] : [product.barcode]);
