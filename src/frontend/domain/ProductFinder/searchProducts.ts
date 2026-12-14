import type { Product } from "@shared/sell/types";
import { foldText } from "./foldText";

// Up to five products whose name, brand or code contain every word typed (RF-VE-01).
export const searchProducts = (products: Product[], words: string[]): Product[] =>
  products
    .filter((product) => {
      const text = foldText(`${product.name} ${product.brand} ${product.code}`);
      return words.every((word) => text.includes(word));
    })
    .slice(0, 5);
