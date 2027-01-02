// RF-VE-21: a code said letter by letter: «eme ocho» is M8, «pe ve ce» is PVC, «a be ce uno dos tres» is ABC 123. The words come folded.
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

const clear = (word: string): string | undefined =>
  named.get(word) ?? (/^[a-zñ]$/.test(word) ? word : undefined);

// «Doble ve», «doble uve», «doble u».
const isDouble = (words: readonly string[], at: number): boolean =>
  wordAt(words, at) === "doble" && /^(u?ve|[uv])$/.test(wordAt(words, at + 1));

const canStart = (words: readonly string[], at: number): boolean => {
  const word = wordAt(words, at);
  if (named.has(word) || isDouble(words, at)) return true;
  return /^[a-np-xzñ]$/.test(word) && clear(wordAt(words, at + 1)) !== undefined;
};

interface Letter extends Read<string> {
  // Among others, or a word of its own.
  isDoubtful: boolean;
}

const letterAt = (words: readonly string[], at: number): Letter | null => {
  if (isDouble(words, at)) return { value: "w", next: at + 2, isDoubtful: false };
  const word = wordAt(words, at);
  const letter = clear(word) ?? doubtful.get(word);
  return letter
    ? { value: letter, next: at + 1, isDoubtful: doubtful.has(word) || joining.test(word) }
    : null;
};

const lettersFrom = (words: readonly string[], at: number): Letter[] => {
  const letter = letterAt(words, at);
  return letter ? [letter, ...lettersFrom(words, letter.next)] : [];
};

const textOf = (letters: readonly Letter[]): string =>
  letters
    .map(({ value }) => value)
    .join("")
    .toUpperCase();

// With no number after it, one alone is a word.
const withoutNumber = (all: readonly Letter[]): Read<Code> | null => {
  const letters = all.slice(0, all.findLastIndex(({ isDoubtful }) => !isDoubtful) + 1);
  const last = letters[1] && letters.at(-1);
  return last ? { value: { letters: textOf(letters), digits: "" }, next: last.next } : null;
};

// «WD-40», «M8», written by the dictation; not «mm2».
const whole = /^(?!mm)([a-zñ]{1,4})-?(\d+)$/;

const writtenCode = (words: readonly string[], at: number): Read<Code> | null => {
  const found = whole.exec(wordAt(words, at));
  if (!found) return null;
  const [, letters, digits] = found as unknown as [string, string, string];
  return { value: { letters: letters.toUpperCase(), digits }, next: at + 1 };
};

export const readCode = (words: readonly string[], at: number): Read<Code> | null => {
  if (!canStart(words, at)) return writtenCode(words, at);
  const letters = lettersFrom(words, at);
  const last = letters.at(-1) as Letter;
  const digits = readWhole(words, last.next);
  if (!digits) return withoutNumber(letters);
  return { value: { letters: textOf(letters), digits: digits.value }, next: digits.next };
};
