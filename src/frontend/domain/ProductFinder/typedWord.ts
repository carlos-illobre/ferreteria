// RF-VE-14, 1: the plural is the same word, with a final «s» or «es»: «tornillo» and «Tornillos», «pincel» and «Pinceles».
import { foldSearchText } from "@shared/catalog/foldSearchText";

export interface TypedWord {
  // Folded, as the products' text.
  word: string;
  // What it is the plural of, if it may be one; only good as a whole word, or «gris» would find «Grifo».
  singulars: string[];
}

// «es» only after a vowel and one of these («pinceles», «conectores»): «llaves» is not the plural of the «llav» of whoever
// is still typing «llave».
const beforeEs = /[aeiou][lnrdjxy]$/;

export const typedWord = (word: string): TypedWord => {
  const [ofS, ofEs] = [word.slice(0, -1), word.slice(0, -2)];
  if (!/[a-z]{3}s$/.test(word)) return { word, singulars: [] };
  return { word, singulars: word.endsWith("es") && beforeEs.test(ofEs) ? [ofS, ofEs] : [ofS] };
};

// Three letters are more often a word being typed: «gri» is not yet «gris».
const minLetters = 4;

// Where the word that begins at `at` ends with its plural, if it has one.
export const pluralEnd = (text: string, at: number, end: number): number => {
  if (end - at < minLetters) return end;
  if (text[end] === "s") return end + 1;
  return text.startsWith("es", end) && beforeEs.test(text.slice(at, end)) ? end + 2 : end;
};

// What is typed, in words.
export const wordsOf = (typed: string): string[] => foldSearchText(typed).split(/\s+/).filter(Boolean);
