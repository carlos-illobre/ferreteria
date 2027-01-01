// RF-VE-16: a product as the likeness compares it. Apart from the index, so that whoever makes thousands ready can stop in between.
import type { Letters } from "./readLetters";
import type { Measure } from "./readMeasures";
import { type LikenessText, type LikenessWord, readLikeness } from "./readLikeness";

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
  letters: Letters;
  // What goes before each of its words, of the ones that have something: «sin», «dos».
  said: ReadonlyMap<string, string>;
  // The word its name begins with; "" if it has none.
  head: string;
  // The ones it writes cut short: «SILIC. NEUTRA».
  cutWords: LikenessWord[];
}

// «(x 100)» in a name, and any number alone of a presentation, is how many come.
const asPack = (one: Measure): Measure => ({ ...one, kind: one.kind ?? "count" });

const measuresOf = (name: LikenessText, brand: LikenessText, presentation: LikenessText): Measure[] => {
  const own = name.measures.map((one) => (one.isTimes && !one.isJoined ? asPack(one) : one));
  const more = [...brand.measures.filter(({ isBrand }) => isBrand), ...presentation.measures.map(asPack)];
  const textOf = ({ value, kind, isBrand }: Measure): string => [value, kind, isBrand].join(" ");
  const said = new Set(own.map(textOf));
  // «Cinta 20 m · Rollo 20 m» says it once.
  return [...own, ...more.filter((one) => !said.has(textOf(one)))];
};

const nothing = readLikeness("");

export const readProduct = <P extends LikenessProduct>(product: P): ReadProduct<P> => {
  const read = (text: string | null): LikenessText => (text ? readLikeness(text) : nothing);
  const name = read(product.name);
  const presentation = read(product.presentation);
  const brand = read(product.brand);
  const words = [...name.words, ...brand.words, ...presentation.words];
  return {
    product,
    measures: measuresOf(name, brand, presentation),
    words: new Set(words.map(({ word }) => word)),
    letters: name,
    said: new Map(words.flatMap(({ word, said }) => (said ? [[word, said] as const] : []))),
    head: name.words[0]?.word ?? "",
    cutWords: words.filter(({ isCut }) => isCut),
  };
};
