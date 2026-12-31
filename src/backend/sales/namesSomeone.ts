// RF-VE-17: whether a text names one of these people by a word that is not the product's own: «cable 2,5 Ruiz» does; «cinta
// plomera», for a customer «Plomera Sur», only if the product does not say so itself.
import { readLikeness } from "@shared/likeness/readLikeness";

const wordsOf = (text: string): string[] => readLikeness(text).words.map(({ word }) => word);

export const namesSomeone = (text: string, names: readonly string[], product: string): boolean => {
  const own = new Set(wordsOf(product));
  const people = new Set(names.flatMap(wordsOf));
  return wordsOf(text).some((word) => people.has(word) && !own.has(word));
};
