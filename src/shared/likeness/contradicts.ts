// RF-VE-17: whether a product says something else than a text, by its measures, its letters or a «sin»: what was picked for a text is
// not chosen again if it does.
import { isOpposed } from "./isOpposed";
import { letterFit } from "./letterFit";
import { measureFit } from "./measureFit";
import { readLikeness } from "./readLikeness";
import type { ReadProduct } from "./readProduct";

export const contradicts = (written: string, product: ReadProduct<unknown>): boolean => {
  const text = readLikeness(written);
  return (
    letterFit(text, product.letters) === "contradicted" ||
    measureFit(text.measures, product.measures).isContradicted ||
    text.words.some(
      ({ word, said }) => product.words.has(word) && isOpposed(said, product.said.get(word) ?? null),
    )
  );
};
