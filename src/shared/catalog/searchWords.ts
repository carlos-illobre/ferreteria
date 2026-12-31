// RNF-30, RF-VE-05: the words of a text a product is searched by, folded as its search text (foldSearchText): the first twenty
// (a product's name has fewer), for each one is a condition of the query and SQLite takes a bounded number.
import { foldSearchText } from "./foldSearchText";

const wordsMax = 20;

export const searchWords = (text: string): string[] =>
  foldSearchText(text).split(/\s+/).filter(Boolean).slice(0, wordsMax);
