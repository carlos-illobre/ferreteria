// CU-06 RF-VE-01 RF-VE-14: the products whose search text has every word typed, for the finders (five) and for Productos
// (as many as it draws): first the ones that match best, then what there is, then the best sellers, then what is typed
// earlier in the name, then a fixed tie-break. The best ones are kept in one pass: with one letter nearly all of the 50.000
// match, and sorting them takes longer than `time.search` (ADR-0029 §8).
import type { Product } from "@shared/sell/types";
import { searchTextOf } from "./searchTextOf";
import { firstPlace, matchQuality } from "./matchQuality";
import { type TypedWord, typedWord } from "./typedWord";

export interface SearchOrder {
  // The place of each product among the best sellers; one that is not there was not sold.
  ranks: ReadonlyMap<string, number>;
  // An order to a supplier: what ran out is what is looked for, so the stock does not count.
  isBuying?: boolean | undefined;
}

interface Found {
  product: Product;
  text: string;
  // Less goes first.
  place: number;
  // Of the word typed first, in the text.
  at: number;
}

const SHOWN = 5;

// Not counted yet: there may be (RF-IN-02).
const isOut = ({ isCounted, stock }: Product): boolean => isCounted && stock !== null && stock <= 0;

type PlaceOf = (product: Product, text: string) => number;

// The three rules in one number, each past all of the next one's: nothing is made of the products that are not shown.
const createPlaceOf = (words: readonly TypedWord[], { ranks, isBuying }: SearchOrder): PlaceOf => {
  const notSold = ranks.size;
  const out = notSold + 1;
  return (product: Product, text: string): number => {
    const quality = matchQuality(text, words);
    const isLast = !isBuying && isOut(product);
    return quality * 2 * out + (isLast ? out : 0) + (ranks.get(product.id) ?? notSold);
  };
};

// The text begins with the name, then the brand, the code and the presentation.
const isBefore = (a: Found, b: Found): boolean => {
  if (a.place !== b.place) return a.place < b.place;
  if (a.at !== b.at) return a.at < b.at;
  if (a.text !== b.text) return a.text < b.text;
  const [mine, theirs] = [a.product, b.product];
  return mine.supplier === theirs.supplier ? mine.id < theirs.id : mine.supplier < theirs.supplier;
};

// How many of the best go before it.
const placeAmong = (best: Found[], found: Found): number => {
  let [from, to] = [0, best.length];
  while (from < to) {
    const middle = (from + to) >> 1;
    if (isBefore(found, best[middle] as Found)) to = middle;
    else from = middle + 1;
  }
  return from;
};

const keep = (best: Found[], found: Found, limit: number): void => {
  const last = best[limit - 1];
  // Most of the ones that tie end here, compared once.
  if (last && !isBefore(found, last)) return;
  best.splice(placeAmong(best, found), 0, found);
  best.length = Math.min(best.length, limit);
};

export interface Ranked {
  // The first ones, up to the limit.
  products: Product[];
  // All the ones that match.
  total: number;
}

// The one search of the finder and of Productos.
export const rankProducts = (
  products: readonly Product[],
  typed: readonly string[],
  // limit: how many of the first ones.
  { limit, ...order }: SearchOrder & { limit: number },
): Ranked => {
  const words = typed.map(typedWord);
  const placeOf = createPlaceOf(words, order);
  const best: Found[] = [];
  let total = 0;
  for (const product of products) {
    const text = searchTextOf(product);
    const place = placeOf(product, text);
    if (place === Infinity) continue;
    total += 1;
    // Passed over before anything is made of it.
    const last = best[limit - 1];
    if (!last || place <= last.place)
      keep(best, { product, text, place, at: firstPlace(text, words) }, limit);
  }
  return { products: best.map(({ product }) => product), total };
};

export const searchProducts = (
  products: readonly Product[],
  typed: readonly string[],
  order: SearchOrder,
): Product[] => rankProducts(products, typed, { ...order, limit: SHOWN }).products;

export const matches = (product: Product, typed: readonly string[]): boolean =>
  matchQuality(searchTextOf(product), typed.map(typedWord)) < Infinity;
