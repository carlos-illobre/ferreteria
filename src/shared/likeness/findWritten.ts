// RF-VE-16: what the written words found of each product that has any of them.
import type { IndexedProduct, LikenessIndex } from "./likenessIndex";
import type { LikenessWord } from "./readLikeness";
import { type WordMatch, wordMatches } from "./wordMatches";

export interface Found {
  // Of what the written words say, how much it has: 0 to 1.
  said: number;
  // Of what its own words say, how much was written.
  written: number;
  sureWords: number;
  hasHead: boolean;
  // The last written word it was found by.
  last: number;
}

interface Asked {
  match: WordMatch;
  // The written word, and how much it says.
  at: number;
  weight: number;
}

const start = (): Found => ({ said: 0, written: 0, sureWords: 0, hasHead: false, last: -1 });

export const findWritten = <P>(
  index: LikenessIndex<P>,
  words: readonly LikenessWord[],
): Map<number, Found> => {
  const matches = words.map((written) => wordMatches(index, written));
  // One the catalog does not have says as much as the rarest: every product lacks it.
  const weights = matches.map((some) => Math.min(1, ...some.map(({ word }) => index.weightOf(word))));
  const all = weights.reduce((sum, weight) => sum + weight, 0);
  const found = new Map<number, Found>();
  const add = (place: number, { match, at, weight }: Asked): void => {
    const one = found.get(place) ?? start();
    // The best way of finding each word comes first.
    if (one.last === at) return;
    found.set(place, one);
    one.last = at;
    one.said += (weight * match.quality) / all;
    one.written += index.weightOf(match.word);
    one.sureWords += Number(match.isSure);
    one.hasHead ||= match.word === (index.products[place] as IndexedProduct<P>).head;
  };
  const asked = matches.flatMap((some, at) =>
    some.map((match) => ({ match, at, weight: weights[at] as number })),
  );
  for (const one of asked) for (const place of index.places.get(one.match.word) as number[]) add(place, one);
  return found;
};
