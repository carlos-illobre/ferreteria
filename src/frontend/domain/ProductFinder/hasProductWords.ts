// RF-VE-01, ADR-0029 §5: every word typed (already folded) is in the product's search text: a device row brings
// it folded by the server; a product of a screen's own data is folded here with the same rule.
import { foldSearchText } from "@shared/catalog/foldSearchText";
import type { CatalogRow } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";
import { productText } from "./productText";

const isRow = (product: Product): product is CatalogRow => "searchText" in product;

export const hasProductWords = (product: Product, words: readonly string[]): boolean => {
  const text = isRow(product) ? product.searchText : foldSearchText(productText(product));
  return words.every((word) => text.includes(word));
};
