// RF-VE-01 RF-TE-14: what the finder shows for what was typed; a whole barcode (a reader that types it) is only its product.
import type { Product } from "@shared/sell/types";
import { codesOf } from "../BarcodeText/codesOf";
import { searchProducts, type SearchOrder } from "./searchProducts";

// Shorter, it is a part of a name or of a supplier's code.
const barcode = /^\d{8,14}$/;

export const typedProducts = (
  products: readonly Product[],
  words: readonly string[],
  order: SearchOrder,
): Product[] => {
  const [word = "", ...others] = words;
  const isCode = !others.length && barcode.test(word);
  const coded = isCode && products.find((product) => codesOf(product).includes(word));
  return coded ? [coded] : searchProducts(products, words, order);
};
