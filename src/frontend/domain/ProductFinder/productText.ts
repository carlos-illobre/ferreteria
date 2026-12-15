import type { Product } from "@shared/sell/types";

// RF-VE-01: what a product search looks in, the same in every screen: name, brand and supplier's code.
// Used with lib/format/hasWords. Replaces the texts built in domain/ProductFinder/searchProducts.ts,
// features/catalog/filterProducts.ts and features/count/components/PickSheet.tsx (which left the code out).
export const productText = (product: Product): string => `${product.name} ${product.brand} ${product.code}`;
