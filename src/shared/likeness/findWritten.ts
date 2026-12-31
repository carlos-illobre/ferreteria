// RF-VE-16: what the written words found of each product that has any of them.
import { isOpposed } from "./isOpposed";
import type { IndexedProduct, LikenessIndex } from "./likenessIndex";
import { likenessRules } from "./likenessRules";
import type { LikenessWord } from "./readLikeness";
import { type WordMatch, wordMatches } from "./wordMatches";

export interface Found {
  // Of what the written words say, how much it has: 0 to 1.
  said: number;
  // Of what its own words say, how much was written.
  written: number;
  // The written words it has, but for a slip or a doubtful beginning; and the ones good enough to choose by.
  hasWords: number;
  sureWords: number;
  // One of them says the opposite in it: «con manija», «SIN manija».
  isOpposed: boolean;
  hasHead: boolean;
  // The last written word it was found by.
  last: number;
}

interface Asked {
  match: WordMatch;
  said: string | null;
  // The written word, and how much it says.
  at: number;
  weight: number;
}

const start = (): Found => ({
  said: 0,
  written: 0,
  hasWords: 0,
  sureWords: 0,
  isOpposed: false,
  hasHead: false,
  last: -1,
});

const saidOf = ({ said }: IndexedProduct<unknown>, { word }: WordMatch): string | null =>
  said.get(word) ?? null;

export const findWritten = <P>(
  index: LikenessIndex<P>,
  words: readonly LikenessWord[],
): Map<number, Found> => {
  const matches = words.map((written) => wordMatches(index, written));
  // One the catalog does not have says as much as the rarest: every product lacks it.
  const weights = matches.map((some) => Math.min(1, ...some.map(({ word }) => index.weightOf(word))));
  const all = weights.reduce((sum, weight) => sum + weight, 0);
  const found = new Map<number, Found>();
  const add = (place: number, { match, said, at, weight }: Asked): void => {
    const product = index.products[place] as IndexedProduct<P>;
    const one = found.get(place) ?? start();
    // The best way of finding each word comes first.
    if (one.last === at) return;
    found.set(place, one);
    one.last = at;
    one.said += (weight * match.quality) / all;
    one.written += index.weightOf(match.word);
    one.hasWords += Number(match.quality >= likenessRules.begins);
    one.sureWords += Number(match.isSure);
    one.isOpposed ||= isOpposed(said, saidOf(product, match));
    one.hasHead ||= match.word === product.head;
  };
  const asked = matches.flatMap((some, at) =>
    some.map((match) => ({
      match,
      said: (words[at] as LikenessWord).said,
      at,
      weight: weights[at] as number,
    })),
  );
  for (const one of asked) for (const place of index.places.get(one.match.word) as number[]) add(place, one);
  return found;
};
