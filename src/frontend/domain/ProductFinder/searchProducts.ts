import { hasWords } from "@lib/format/hasWords";
import type { Product } from "@shared/sell/types";
import { productText } from "./productText";

// Up to five products whose name, brand or code contain every word typed (RF-VE-01).
export const searchProducts = (products: Product[], words: readonly string[]): Product[] =>
  products.filter((product) => hasWords(productText(product), words)).slice(0, 5);
