// RF-VE-16: a text as the likeness compares it, the same for what was written by hand and for a product: its words without case,
// accents, plurals, abbreviations nor the ones that say nothing, and its measures.
import { foldSearchText } from "../catalog/foldSearchText";
import { abbreviations } from "./abbreviations";
import { readMeasures, type Measure } from "./readMeasures";

export interface LikenessWord {
  word: string;
  // Written with a dot: cut short on purpose.
  isCut: boolean;
  // It ends as a word does («cano», «mallas»), not as one cut short («transp»).
  isWhole: boolean;
}

export interface LikenessText {
  words: LikenessWord[];
  measures: Measure[];
  // «c/»: not a word to look for, but «sin» denies it.
  hasWith: boolean;
}

const silent = new Set("con de del la el los las lo al en por para un una unos unas tipo cada".split(" "));
// «c/», «s/», «p/»; «c/u» says nothing.
const slashed: [RegExp, string][] = [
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
      // «Cupla galvanizada», «Niple galvanizado».
      .replace(/(ad|ic)[ao]$/, "$1")
  );
};

const wordOf = (written: string, dot: string): LikenessWord => {
  const full = abbreviations[written] ?? abbreviations[singular(written)];
  if (full) return { word: singular(full), isCut: false, isWhole: true };
  return { word: singular(written), isCut: dot === ".", isWhole: /[aeiou]s?$/.test(written) };
};

const wordsOf = (rest: string): LikenessWord[] => {
  const written = [...rest.matchAll(/([a-z0-9]{2,})(\.?)/g)] as unknown as [string, string, string][];
  const words = written.filter(([, word]) => !silent.has(word)).map(([, word, dot]) => wordOf(word, dot));
  // Each one once.
  return [...new Map(words.map((one) => [one.word, one])).values()];
};

export const readLikeness = (text: string): LikenessText => {
  const opened = slashed.reduce((now, [from, to]) => now.replace(from, to), foldSearchText(text));
  const { measures, rest } = readMeasures(opened);
  return { words: wordsOf(rest), measures, hasWith: /(?<![a-z0-9])con(?![a-z0-9])/.test(rest) };
};
