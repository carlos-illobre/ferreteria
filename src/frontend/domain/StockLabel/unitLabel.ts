// How the product's quantities are written: its fraction unit, or «un.».
import type { Product } from "@shared/sell/types";

export const unitLabel = (product: Pick<Product, "unit">): string => product.unit ?? "un.";
