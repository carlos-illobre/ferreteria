// RF-IN-11, ADR-0026 §1: a list shows the small photo of a device row; a product of a screen's own data has only
// the large one.
import type { CatalogRow } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";

const isRow = (product: Product): product is CatalogRow => "thumbUrl" in product;

export const thumbOf = (product: Product): string | null =>
  isRow(product) ? product.thumbUrl : product.photoUrl;
