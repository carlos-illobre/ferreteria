// RF-VE-17: whether a text names one of some people (wordsOfNames) by a word that is not the product's own: «cable 2,5 Ruiz» does;
// «cinta plomera», for a customer «Plomera Sur», only if the product does not say so itself.
import { wordsOfNames } from "./wordsOfNames";

export const namesSomeone = (text: string, people: ReadonlySet<string>, product: string): boolean => {
  const own = wordsOfNames([product]);
  return [...wordsOfNames([text])].some((word) => people.has(word) && !own.has(word));
};
