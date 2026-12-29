// CU-06 RF-IN-14
import type { Product } from "@shared/sell/types";

// «Sin contar»: nobody counted it yet; «Sin stock»: counted, and none left (RF-IN-14).
export type StockFilter = "all" | "uncounted" | "out";

export interface ProductFilter {
  stock: StockFilter;
  // null: every supplier.
  supplier: string | null;
}

const isUncounted = (product: Product): boolean => !product.isCounted || product.stock === null;

const stockTests: Record<StockFilter, (product: Product) => boolean> = {
  all: () => true,
  uncounted: isUncounted,
  out: (product) => !isUncounted(product) && Number(product.stock) <= 0,
};

// The stock filter goes with the supplier one.
export const filterProducts = (products: Product[], { stock, supplier }: ProductFilter): Product[] =>
  products.filter(
    (product) => (supplier === null || product.supplier === supplier) && stockTests[stock](product),
  );
