// RF-VE-16: what is done with the products like a written text: a clear one is chosen, to be checked; several, shown to pick
// one; none, nothing. The noted price and the best sellers only order the ones shown.
import type { Alike } from "./alikeProducts";
import { likenessRules as rules } from "./likenessRules";

export interface Hints<P> {
  // Its place among the best sellers, from 0 (the first) to 1; 1 if it was not sold (RF-VE-14).
  sellsAt: (product: P) => number;
  // Whether the noted price is near one of its own.
  isNearPrice: (product: P) => boolean;
}

export interface Choice<P> {
  chosen: P | null;
  options: P[];
}

const isClear = (first: Alike<unknown>, second = 0): boolean =>
  first.isSure && first.score >= rules.chosenFrom && first.score - second >= rules.chosenGap;

export const chooseAlike = <P>(alike: readonly Alike<P>[], hints: Hints<P>): Choice<P> => {
  const [first, second] = alike;
  if (!first) return { chosen: null, options: [] };
  if (isClear(first, second?.score)) return { chosen: first.product, options: [] };
  const placeOf = ({ product, score }: Alike<P>): number =>
    score +
    rules.bestSeller * (1 - hints.sellsAt(product)) +
    rules.nearPrice * Number(hints.isNearPrice(product));
  const options = alike
    .filter(({ score }) => first.score - score <= rules.shownReach)
    .map((one) => ({ product: one.product, place: placeOf(one) }))
    .sort((a, b) => b.place - a.place)
    .slice(0, rules.shownMost)
    .map(({ product }) => product);
  return { chosen: null, options };
};
