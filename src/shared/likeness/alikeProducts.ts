// RF-VE-16, ADR-0034 §4: the products most like what was written by hand, without AI, the most alike first: what part of the
// written words each one has, by how much each says; the measures, strict; and, for little, what the product has and nobody wrote.
// A pure function: the notebook's today, and whatever else is read from a paper.
import { type Found, findWritten } from "./findWritten";
import type { IndexedProduct, LikenessIndex } from "./likenessIndex";
import { likenessRules as rules } from "./likenessRules";
import { letterFit, type LetterFit } from "./letterFit";
import { type MeasureFit, measureFit } from "./measureFit";
import { type LikenessText, readLikeness } from "./readLikeness";

export interface Alike<P> {
  product: P;
  // 0 to 1.
  score: number;
  // Nothing written is missing from it, contradicted nor doubtful, and no other product has it all: it may be chosen.
  isSure: boolean;
}

interface Fit {
  found: Found;
  measures: MeasureFit;
  letters: LetterFit;
}

const factorOf = ({ found, measures, letters }: Fit): number =>
  measures.factor *
  (found.hasHead ? 1 : rules.headless) *
  (found.isOpposed ? rules.contradicted : 1) *
  (letters === "same" ? 1 : rules.unsaid);

const unwrittenOf = ({ found, measures }: Fit, weight: number): number =>
  rules.unwrittenWords * (1 - found.written / weight) + rules.unwrittenMeasures * Number(measures.hasMore);

interface Compared<P> extends Alike<P> {
  // It has all that was written, even if some of it leaves a doubt.
  hasAll: boolean;
}

const compare = <P extends { isDiscontinued: boolean }>(
  text: LikenessText,
  one: IndexedProduct<P>,
  found: Found,
): Compared<P>[] => {
  const measures = measureFit(text.measures, one.measures);
  const fit = { found, measures, letters: letterFit(text, one.letters) };
  const factor = factorOf(fit);
  const said = found.said * factor;
  if (said < rules.shownFrom) return [];
  const { product, weight } = one;
  const hasAll = factor === 1 && found.hasWords === text.words.length;
  const isSure = [
    ...[found.sureWords === text.words.length, factor === 1],
    ...[measures.isSure, !product.isDiscontinued],
  ].every(Boolean);
  return [{ product, score: said - unwrittenOf(fit, weight), isSure, hasAll }];
};

export const alikeProducts = <P extends { isDiscontinued: boolean }>(
  index: LikenessIndex<P>,
  written: string,
): Alike<P>[] => {
  const text = readLikeness(written);
  const compared = [...findWritten(index, text.words)]
    // Nothing makes it more than what it has of the words.
    .filter(([, { said }]) => said >= rules.shownFrom)
    .flatMap(([place, found]) => compare(text, index.products[place] as IndexedProduct<P>, found))
    .sort((a, b) => b.score - a.score);
  const all = compared.filter(({ hasAll }) => hasAll);
  // Two that have all that was written («Silicona», «SILIC.»): nobody can say which one it is.
  const isAlone = (one: Compared<P>): boolean => all.every((other) => other === one);
  return compared.map((one) => ({
    ...{ product: one.product, score: one.score, isSure: one.isSure && isAlone(one) },
  }));
};
