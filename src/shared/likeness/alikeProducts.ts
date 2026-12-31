// RF-VE-16, ADR-0034 §4: the products most like what was written by hand, without AI, the most alike first: what part of the
// written words each one has, by how much each says; the measures, strict; and, for little, what the product has and nobody wrote.
// A pure function: the notebook's today, and whatever else is read from a paper.
import { type Found, findWritten } from "./findWritten";
import type { IndexedProduct, LikenessIndex } from "./likenessIndex";
import { likenessRules as rules } from "./likenessRules";
import { type MeasureFit, measureFit } from "./measureFit";
import { type LikenessText, readLikeness } from "./readLikeness";

export interface Alike<P> {
  product: P;
  // 0 to 1.
  score: number;
  // Nothing written is missing from it nor doubtful: it may be chosen.
  isSure: boolean;
}

// «c/ llave» and «s/ llave» are two products, though the word is the same.
const isOpposite = ({ words, hasWith }: LikenessText, has: ReadonlySet<string>): boolean => {
  const isWithout = words.some(({ word }) => word === "sin");
  return has.has("sin") ? hasWith && !isWithout : isWithout;
};

const factorOf = (fit: MeasureFit, { hasHead }: Found, isOther: boolean): number =>
  fit.factor * (hasHead ? 1 : rules.headless) * (isOther ? rules.contradicted : 1);

const unwrittenOf = (fit: MeasureFit, { written }: Found, weight: number): number =>
  rules.unwrittenWords * (1 - written / weight) + rules.unwrittenMeasures * Number(fit.hasMore);

export const alikeProducts = <P extends { isDiscontinued: boolean }>(
  index: LikenessIndex<P>,
  written: string,
): Alike<P>[] => {
  const text = readLikeness(written);
  const alikeOf = ([place, found]: [number, Found]): Alike<P>[] => {
    const { product, measures, words, weight } = index.products[place] as IndexedProduct<P>;
    const fit = measureFit(text.measures, measures);
    const isOther = isOpposite(text, words);
    const said = found.said * factorOf(fit, found, isOther);
    if (said < rules.shownFrom) return [];
    const isWhole = found.sureWords === text.words.length && found.hasHead && !isOther;
    const isSure = [fit.isSure, isWhole, !product.isDiscontinued].every(Boolean);
    return [{ product, score: said - unwrittenOf(fit, found, weight), isSure }];
  };
  return (
    [...findWritten(index, text.words)]
      // Nothing makes it more than what it has of the words.
      .filter(([, { said }]) => said >= rules.shownFrom)
      .flatMap(alikeOf)
      .sort((a, b) => b.score - a.score)
  );
};
