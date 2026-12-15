import { hasWords } from "@lib/format/hasWords";
import { productText } from "@domain/ProductFinder/productText";
import type { Product } from "@shared/sell/types";

// «Sin contar»: nobody counted it yet; «Sin stock»: counted, and none left (RF-IN-14).
export type StockFilter = "all" | "uncounted" | "out";

export interface ProductFilter {
  stock: StockFilter;
  // null: every supplier.
  supplier: string | null;
  query: string;
}

const isUncounted = (product: Product): boolean => !product.isCounted || product.stock === null;

const stockTests: Record<StockFilter, (product: Product) => boolean> = {
  all: () => true,
  uncounted: isUncounted,
  out: (product) => !isUncounted(product) && (product.stock ?? 0) <= 0,
};

// The stock filter goes with the supplier one (docs/ux/maqueta catalog.html shown()).
export const filterProducts = (products: Product[], { stock, supplier, query }: ProductFilter): Product[] =>
  products.filter(
    (product) =>
      (supplier === null || product.supplier === supplier) &&
      stockTests[stock](product) &&
      // Every word typed is in the name, the brand or the supplier's code (RF-VE-01).
      hasWords(productText(product), query),
  );
