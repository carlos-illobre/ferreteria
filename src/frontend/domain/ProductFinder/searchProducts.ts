// CU-06 RF-VE-01
import type { Product } from "@shared/sell/types";
import { hasProductWords } from "./hasProductWords";

// Up to five products whose search text has every word typed (RF-VE-01).
export const searchProducts = (products: Product[], words: readonly string[]): Product[] =>
  products.filter((product) => hasProductWords(product, words)).slice(0, 5);
