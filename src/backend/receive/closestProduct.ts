// ADR-0034 §4, RF-CO-08: the product whose words are most like a line read from a delivery note, and how much (the
// part of the read words it has, 0–1); null when it has none of them. A delivery note shortens words («AJUST.»,
// «PROF»): a read word of three letters or more matches a product word it starts.
import { foldSearchText } from "@shared/catalog/foldSearchText";

const wordsOf = (text: string): string[] =>
  foldSearchText(text)
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 1);

const hasWord = (productWords: string[], read: string): boolean =>
  productWords.some((word) => word === read || (read.length > 2 && word.startsWith(read)));

const nearness = (read: string[], searchText: string): number => {
  const productWords = wordsOf(searchText);
  return read.filter((word) => hasWord(productWords, word)).length / read.length;
};

export const closestProduct = <P extends { searchText: string }>(
  products: P[],
  text: string,
): { product: P; score: number } | null => {
  const read = wordsOf(text);
  if (!read.length) return null;
  const scored = products.map((product) => ({ product, score: nearness(read, product.searchText) }));
  return scored.reduce<{ product: P; score: number } | null>(
    (one, other) => (other.score > (one?.score ?? 0) ? other : one),
    null,
  );
};
