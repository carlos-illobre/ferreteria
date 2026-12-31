// RF-VE-16: of all the products like a written text, the few worth looking at the price of: among the ones alike as much, the
// ones that sell most.
import type { Alike } from "./alikeProducts";
import { likenessRules as rules } from "./likenessRules";

export const likeliest = <P>(alike: readonly Alike<P>[], sellsAt: (product: P) => number): Alike<P>[] =>
  alike
    .map((one) => ({ one, place: one.score - rules.bestSeller * sellsAt(one.product) }))
    .sort((a, b) => b.place - a.place)
    .slice(0, rules.candidates)
    .map(({ one }) => one)
    .sort((a, b) => b.score - a.score);
