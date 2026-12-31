// RF-VE-16: a product as the likeness compares it. Apart from the index, so that whoever makes thousands ready can stop in between.
import type { Measure } from "./readMeasures";
import { type LikenessText, readLikeness } from "./readLikeness";

// What is compared of a product. Not its code: a number that says nothing would pass for a measure.
export interface LikenessProduct {
  id: string;
  name: string;
  brand: string | null;
  presentation: string | null;
  // Its supplier took it out of the list: it is shown, never chosen.
  isDiscontinued: boolean;
}

export interface ReadProduct<P> {
  product: P;
  measures: Measure[];
  words: ReadonlySet<string>;
  // The word its name begins with; "" if it has none.
  head: string;
  // The ones it writes cut short: «SILIC. NEUTRA».
  cutWords: string[];
}

const measuresOf = (name: Measure[], presentation: Measure[]): Measure[] => {
  const isSaid = (one: Measure): boolean =>
    name.some(({ value, kind }) => value === one.value && kind === one.kind);
  // «Cinta 20 m · Rollo 20 m» says it once.
  return [...name, ...presentation.filter((one) => !isSaid(one))];
};

const nothing = readLikeness("");

export const readProduct = <P extends LikenessProduct>(product: P): ReadProduct<P> => {
  const read = (text: string | null): LikenessText => (text ? readLikeness(text) : nothing);
  const name = read(product.name);
  const presentation = read(product.presentation);
  const words = [...name.words, ...read(product.brand).words, ...presentation.words];
  return {
    product,
    measures: measuresOf(name.measures, presentation.measures),
    words: new Set(words.map(({ word }) => word)),
    head: name.words[0]?.word ?? "",
    cutWords: words.filter(({ isCut }) => isCut).map(({ word }) => word),
  };
};
