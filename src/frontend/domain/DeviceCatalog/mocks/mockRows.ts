// Mocks mode: the invented products of domain/mocks as the device keeps them (ADR-0029 §1).
import { foldSearchText } from "@shared/catalog/foldSearchText";
import type { CatalogRow } from "@shared/catalog/types";
import { products } from "../../mocks/products";
import { productText } from "../../ProductFinder/productText";

export const mockRows: CatalogRow[] = products.map((product) => ({
  ...product,
  searchText: foldSearchText(productText(product)),
  barcodes: product.barcode === null ? [] : [product.barcode],
  status: product.isDiscontinued ? "discontinued" : "listed",
  thumbUrl: product.photoUrl,
}));
