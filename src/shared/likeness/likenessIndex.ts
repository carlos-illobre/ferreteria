// RF-VE-16: the catalog made ready to be compared with what was written: which products have each word, how much each word says (the
// rarer in the catalog, the more) and each product's measures. It serves while the texts are the same.
import type { ReadProduct } from "./readProduct";

export interface IndexedProduct<P> extends ReadProduct<P> {
  // How much all its words say.
  weight: number;
}

export interface LikenessIndex<P> {
  products: IndexedProduct<P>[];
  // By word, the places in products of the ones that have it.
  places: ReadonlyMap<string, number[]>;
  // In order, to find the ones that begin with something.
  words: string[];
  // The ones it writes cut short, with their letters.
  cutWords: ReadonlyMap<string, number>;
  // Of a word it has.
  weightOf: (word: string) => number;
}

const placesOf = (read: readonly ReadProduct<unknown>[]): Map<string, number[]> => {
  const places = new Map<string, number[]>();
  const add = (word: string, at: number): void => {
    const some = places.get(word);
    if (some) some.push(at);
    else places.set(word, [at]);
  };
  for (const [at, { words }] of read.entries()) for (const word of words) add(word, at);
  return places;
};

export const likenessIndex = <P>(read: readonly ReadProduct<P>[]): LikenessIndex<P> => {
  const places = placesOf(read);
  const all = 1 + read.length;
  // From 0, in every product, to 1: in one, or in none.
  const weights = new Map(
    [...places].map(([word, some]) => [word, Math.log(all / some.length) / Math.log(all)]),
  );
  const weightOf = (word: string): number => weights.get(word) as number;
  const products = read.map((one) => ({
    ...one,
    weight: [...one.words].reduce((sum, word) => sum + weightOf(word), 0),
  }));
  const cutWords = new Map(read.flatMap((one) => one.cutWords).map(({ word, length }) => [word, length]));
  return { products, places, words: [...places.keys()].sort(), cutWords, weightOf };
};
