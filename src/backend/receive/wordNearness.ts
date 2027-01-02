// ADR-0034 §4, RF-CO-08: how much a product is like a line read from a delivery note: the part of the read words it has, 0–1. A delivery
// note shortens words («AJUST.», «PROF»): a read word of three letters or more matches a product word it starts.
import { foldSearchText } from "@shared/catalog/foldSearchText";

const wordsOf = (text: string): string[] =>
  foldSearchText(text)
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 1);

const hasWord = (productWords: string[], read: string): boolean =>
  productWords.some((word) => word === read || (read.length > 2 && word.startsWith(read)));

export const wordNearness = (text: string): ((product: { searchText: string }) => number) => {
  const read = wordsOf(text);
  return ({ searchText }) => {
    const productWords = wordsOf(searchText);
    return read.filter((word) => hasWord(productWords, word)).length / Math.max(1, read.length);
  };
};
