// CU-09
// A discontinued product is still sold while there is stock (RF-VE-02).
import type { Product } from "@shared/sell/types";

export const isSellable = (product: Product): boolean => !product.isDiscontinued || (product.stock ?? 0) > 0;
