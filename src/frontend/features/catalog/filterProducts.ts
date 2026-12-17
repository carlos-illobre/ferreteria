// CU-06 RF-VE-01 RF-IN-14
import { hasProductWords } from "@domain/ProductFinder/hasProductWords";
import { foldSearchText } from "@shared/catalog/foldSearchText";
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
  out: (product) => !isUncounted(product) && Number(product.stock) <= 0,
};

// The stock filter goes with the supplier one.
export const filterProducts = (products: Product[], { stock, supplier, query }: ProductFilter): Product[] => {
  const words = foldSearchText(query).split(/\s+/).filter(Boolean);
  return products.filter(
    (product) =>
      (supplier === null || product.supplier === supplier) &&
      stockTests[stock](product) &&
      // Every word typed is in the product's search text (RF-VE-01).
      hasProductWords(product, words),
  );
};
