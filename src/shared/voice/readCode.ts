// RF-VE-19: a code said letter by letter: «eme ocho» is M8, «pe ve ce» is PVC, «a be ce uno dos tres» is ABC 123. The words come folded.
import { type Read, readWhole, wordAt } from "./numberWords";

export interface Code {
  letters: string;
  digits: string;
}

const named = new Map(
  "be:b ce:c efe:f ge:g hache:h jota:j ka:k ele:l eme:m ene:n eñe:ñ pe:p cu:q erre:r uve:v ve:v equis:x zeta:z"
    .split(" ")
    .map((one) => one.split(":") as [string, string]),
);
// Also words of their own: letters only among others, and last only before a number («te», «de», «a»).
const doubtful = new Map([
  ["de", "d"],
  ["te", "t"],
  ["ese", "s"],
]);
const joining = /^[aeoy]$/;

const isLetter = (word: string): boolean => /^[a-zñ]$/.test(word);
const clear = (word: string): string | undefined => named.get(word) ?? (isLetter(word) ? word : undefined);

const canStart = (words: readonly string[], at: number): boolean => {
  const word = wordAt(words, at);
  if (named.has(word)) return true;
  return /^[a-np-xzñ]$/.test(word) && clear(wordAt(words, at + 1)) !== undefined;
};

const lettersFrom = (words: readonly string[], at: number): string[] => {
  const word = wordAt(words, at);
  const letter = clear(word) ?? doubtful.get(word);
  return letter ? [letter, ...lettersFrom(words, at + 1)] : [];
};

const isDoubtful = (word: string): boolean => doubtful.has(word) || joining.test(word);

// With no number after it, one alone is a word.
const withoutNumber = (words: readonly string[], at: number): Read<Code> | null => {
  const letters = lettersFrom(words, at);
  while (isDoubtful(wordAt(words, at + letters.length - 1))) letters.pop();
  return letters.length > 1
    ? { value: { letters: letters.join("").toUpperCase(), digits: "" }, next: at + letters.length }
    : null;
};

export const readCode = (words: readonly string[], at: number): Read<Code> | null => {
  if (!canStart(words, at)) return null;
  const letters = lettersFrom(words, at);
  const digits = readWhole(words, at + letters.length);
  if (!digits) return withoutNumber(words, at);
  return { value: { letters: letters.join("").toUpperCase(), digits: digits.value }, next: digits.next };
};
