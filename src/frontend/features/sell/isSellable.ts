import type { Product } from "@shared/sell/types";

// A discontinued product is still sold while there is stock (RF-VE-02).
export const isSellable = (product: Product): boolean => !product.isDiscontinued || (product.stock ?? 0) > 0;
