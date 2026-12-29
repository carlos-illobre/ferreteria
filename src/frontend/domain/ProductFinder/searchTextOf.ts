// RF-VE-01, ADR-0029 §5: the text a product is searched by: a device row brings
// it folded by the server; a product of a screen's own data gets the same text here.
import { productSearchText } from "@shared/catalog/productSearchText";
import type { CatalogRow } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";

const isRow = (product: Product): product is CatalogRow => "searchText" in product;

export const searchTextOf = (product: Product): string =>
  isRow(product) ? product.searchText : productSearchText(product);
