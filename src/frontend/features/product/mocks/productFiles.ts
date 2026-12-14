import type { ProductFile } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";
import { priceHistoryOf } from "./priceHistory";

// What the mockup knows of the llave ajustable (docs/ux/maqueta/desktop/product): its barcodes are the
// ones the mockup shows, one from the list and one associated.
const LLAVE: Omit<ProductFile, "product" | "priceHistory"> = {
  shortName: "Llave ajustable 6″ Bulit",
  status: "listed",
  countedAt: "05/12, 10:12",
  listSheet: "Herramientas",
  barcodes: [
    { code: "7798123456789", isFromList: true },
    { code: "7791004522103", isFromList: false },
  ],
  location: "Pasillo 2 · Estante C",
  minStock: 4,
};

// Any other product: what its line of the list says, not placed and without a minimum yet.
const fileOf = (product: Product): Omit<ProductFile, "product" | "priceHistory"> => ({
  shortName: product.name,
  status: product.isDiscontinued ? "discontinued" : "listed",
  countedAt: product.isCounted ? "01/12, 18:40" : null,
  listSheet: null,
  barcodes: product.barcode ? [{ code: product.barcode, isFromList: true }] : [],
  location: null,
  minStock: null,
});

export const productFileOf = (product: Product): ProductFile => ({
  ...(product.id === "p3" ? LLAVE : fileOf(product)),
  product,
  priceHistory: priceHistoryOf(product.id, product.listPrice),
});
