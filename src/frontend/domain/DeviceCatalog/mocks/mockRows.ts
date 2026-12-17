// Mocks mode: the invented products of domain/mocks as the device keeps them (ADR-0029 §1).
import { productSearchText } from "@shared/catalog/productSearchText";
import type { CatalogRow } from "@shared/catalog/types";
import { products } from "../../mocks/products";

export const mockRows: CatalogRow[] = products.map((product) => ({
  ...product,
  searchText: productSearchText(product),
  barcodes: product.barcode === null ? [] : [product.barcode],
  status: product.isDiscontinued ? "discontinued" : "listed",
  thumbUrl: product.photoUrl,
}));
