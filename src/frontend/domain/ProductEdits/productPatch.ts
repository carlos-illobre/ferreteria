// What a screen changes of a product in its list. A row of the catalog keeps every code of the product, the one shown first.
import type { Product } from "@shared/sell/types";

export type ProductPatch = Partial<Product> & { barcodes?: string[] };
