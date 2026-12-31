// RF-VE-16: a text as the likeness compares it, the same for what was written by hand and for a product: its words without case,
// accents, plurals, abbreviations nor the ones that say nothing, its letters and its measures.
import { foldSearchText } from "../catalog/foldSearchText";
import { abbreviations } from "./abbreviations";
import { type Letters, readLetters } from "./readLetters";
import { readMeasures, type Measure } from "./readMeasures";

export interface LikenessWord {
  word: string;
  // Written with a dot: cut short on purpose.
  isCut: boolean;
  // Its letters as it was written.
  length: number;
  // It ends as a word does («cano», «mallas», «pincel»), not as one cut short («transp»).
  isWhole: boolean;
  // What goes before it and makes it another thing: «sin», or how many («un punto», «dos puntos»).
  said: string | null;
}

export interface LikenessText extends Letters {
  words: LikenessWord[];
  measures: Measure[];
}

const silent = new Set("con de del la el los las lo al en por para un una unos unas tipo cada".split(" "));
// «c/», «s/», «p/»; «c/u» says nothing.
const written: [RegExp, string][] = [
  [/(?<![a-z0-9])c\/u(?![a-z])\.?/g, " "],
  [/(?<![a-z0-9])c\//g, " con "],
  [/(?<![a-z0-9])s\//g, " sin "],
  [/(?<![a-z0-9])p\//g, " para "],
];

// The plural and its word end alike («tornillos», «pinceles», «aires», «lápices»), and so do both genders. Both sides go through here, so it need not be
// a word.
const singular = (word: string): string => {
  if (!/^[a-z]{3,}$/.test(word)) return word;
  return (
    word
      .replace(/(?<=...)s$/, "")
      .replace(/([aeiou][lnrdjxy])e$/, "$1")
      .replace(/ce$/, "z")
      // «Cupla galvanizada», «Niple galvanizado»; «pico» and «pica» are two things.
      .replace(/(?<=..)(ad|ic)[ao]$/, "$1")
  );
};

const wordOf = (written: string, dot: string): Omit<LikenessWord, "said"> => {
  const full = abbreviations[written] ?? abbreviations[singular(written)];
  if (full) return { word: singular(full), isCut: false, length: written.length, isWhole: true };
  const isWhole = /[aeiou][lnrsz]?s?$|[aeiou]d$/.test(written);
  return { word: singular(written), isCut: dot === ".", length: written.length, isWhole };
};

interface Token {
  text: string;
  dot: string;
}

const ones = new Set(["un", "una", "uno"]);
const numerals = new Set(["sin", "dos", "tres", "cuatro"]);
// What a word says of the next one that says something; an article in between changes nothing.
const saidBy = (text: string, before: string | null): string | null => {
  if (ones.has(text)) return "un";
  if (numerals.has(text)) return text;
  return silent.has(text) ? before : null;
};

const wordsOf = (tokens: readonly Token[]): LikenessWord[] => {
  const words: LikenessWord[] = [];
  let said: string | null = null;
  for (const { text, dot } of tokens) {
    if (text.length > 1 && !silent.has(text)) words.push({ ...wordOf(text, dot), said });
    said = saidBy(text, said);
  }
  // Each one once.
  return [...new Map(words.map((one) => [one.word, one])).values()];
};

export const readLikeness = (text: string): LikenessText => {
  const opened = written.reduce((now, [from, to]) => now.replace(from, to), foldSearchText(text));
  // «P.V.C.» is «PVC».
  const joined = opened.replace(/(?<![a-z0-9])(?:[a-z]\.){2,}/g, (all) => `${all.replaceAll(".", "")} `);
  const { measures, rest } = readMeasures(joined);
  const tokens = Array.from(rest.matchAll(/([a-z0-9]+)(\.?)/g), (found) => {
    const [, one, dot] = found as unknown as [string, string, string];
    return { text: one, dot };
  });
  return { words: wordsOf(tokens), measures, ...readLetters(tokens.map((token) => token.text)) };
};
