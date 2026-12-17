// ADR-0034 §4: a line read from a delivery note linked to a product of its supplier, without AI: by the supplier's
// code, then by barcode, then by the words of the text among that supplier's products. null: none is near enough,
// so it becomes a provisional product (RF-CO-08).
import { foldSearchText } from "@shared/catalog/foldSearchText";

export interface SupplierProduct {
  id: string;
  code: string | null;
  name: string;
  brand: string | null;
  searchText: string;
  unitsPerPack: number | null;
  barcodes: string[];
}

export interface ReadLine {
  code: string | null;
  text: string;
}

// Part of the read words a product must have.
const NEAR_ENOUGH = 0.6;

const sameCode = (one: string, other: string): boolean =>
  one.replace(/\s+/g, "").toUpperCase() === other.replace(/\s+/g, "").toUpperCase();

const wordsOf = (text: string): string[] =>
  foldSearchText(text)
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 1);

// A delivery note shortens words («AJUST.», «PROF»): a read word of three letters or more matches a product word
// it starts.
const hasWord = (productWords: string[], read: string): boolean =>
  productWords.some((word) => word === read || (read.length > 2 && word.startsWith(read)));

const nearness = (read: string[], product: SupplierProduct): number => {
  const productWords = wordsOf(product.searchText);
  return read.filter((word) => hasWord(productWords, word)).length / read.length;
};

const byWords = (products: SupplierProduct[], text: string): SupplierProduct | null => {
  const read = wordsOf(text);
  if (!read.length) return null;
  const scored = products.map((product) => ({ product, score: nearness(read, product) }));
  const best = scored.reduce((one, other) => (other.score > one.score ? other : one), {
    product: null as SupplierProduct | null,
    score: 0,
  });
  return best.score >= NEAR_ENOUGH ? best.product : null;
};

export const productMatch = (products: SupplierProduct[], line: ReadLine): SupplierProduct | null => {
  const { code } = line;
  if (code !== null && code.trim()) {
    const found =
      products.find((product) => product.code !== null && sameCode(product.code, code)) ??
      products.find((product) => product.barcodes.some((barcode) => sameCode(barcode, code)));
    if (found) return found;
  }
  return byWords(products, line.text);
};
