import type { Product } from "@shared/sell/types";

// How the product's quantities are written: its fraction unit, or «un.».
export const unitLabel = (product: Pick<Product, "unit">): string => product.unit ?? "un.";
