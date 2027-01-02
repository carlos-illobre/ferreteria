// RF-VE-21: what was said to find a product, in parts: words, measures, codes and the «por» between two measures.
import { foldSearchText } from "../catalog/foldSearchText";
import { type Read, wordAt } from "./numberWords";
import { type Amount, readAmount } from "./readAmount";
import { type Code, readCode } from "./readCode";

export type SpokenPart =
  | { kind: "word"; text: string }
  | { kind: "amount"; amount: Amount }
  | { kind: "code"; code: Code }
  | { kind: "times" }
  // «Número», before one.
  | { kind: "sign" };

export interface Spoken {
  // As the dictation wrote them.
  said: string[];
  parts: SpokenPart[];
}

const marks: [RegExp, string][] = [
  // What the dictation may have written by itself: «8x50», «1½», 6", «8mm», «3 eme».
  [/½/g, " 1/2 "],
  [/¼/g, " 1/4 "],
  [/¾/g, " 3/4 "],
  [/(\d)\s*(?:["”″]|'')/g, "$1 pulgadas "],
  [/(\d)\s*[x×*]\s*(?=\d)/gi, "$1 x "],
  [/(\d)(mm|cm|ml|cc|kg|°)(?![a-z])/gi, "$1 $2 "],
  [/(\d)([wv])(?![a-z0-9])/gi, "$1 $2"],
  [/(?<![^\s])(?:tres|3) eme(?![^\s])/gi, "3M"],
];

const asked = /^busc(a|ar|ame|o)$/;
const silent = new Set("de del la el los las lo al un una unos unas".split(" "));
export const isSilent = (word: string): boolean => silent.has(foldSearchText(word));

const wordsSaid = (transcript: string): string[] => {
  const words = marks
    .reduce((text, [from, to]) => text.replace(from, to), transcript)
    .split(/\s+/)
    .map((word) => word.replace(/^[¿¡]+|[.,;:?!]+$/g, ""))
    .filter(Boolean);
  return asked.test(foldSearchText(wordAt(words, 0))) ? words.slice(1) : words;
};

const isTimes = (words: readonly string[], at: number): boolean =>
  /^(por|x|equis)$/.test(wordAt(words, at)) && readAmount(words, at + 1) !== null;

// «Un martillo»: nothing is counted.
const isArticle = (word: string, { unit, fraction, decimals }: Amount): boolean =>
  /^una?$/.test(word) && [unit, fraction, decimals].every((one) => one === null);

const amountPart = (words: readonly string[], at: number): Read<SpokenPart> | null => {
  const amount = readAmount(words, at);
  if (!amount || isArticle(wordAt(words, at), amount.value)) return null;
  return { value: { kind: "amount", amount: amount.value }, next: amount.next };
};

const codePart = (words: readonly string[], at: number): Read<SpokenPart> | null => {
  const code = readCode(words, at);
  return code && { value: { kind: "code", code: code.value }, next: code.next };
};

const isSign = (words: readonly string[], at: number): boolean =>
  /^(numero|nro|n[°º]|#)$/.test(wordAt(words, at)) && readAmount(words, at + 1) !== null;

const readPart = (words: readonly string[], at: number): Read<SpokenPart> | null => {
  if (isTimes(words, at)) return { value: { kind: "times" }, next: at + 1 };
  if (isSign(words, at)) return { value: { kind: "sign" }, next: at + 1 };
  return codePart(words, at) ?? amountPart(words, at);
};

const partsFrom = (words: readonly string[], said: readonly string[], at: number): SpokenPart[] => {
  const text = wordAt(said, at);
  if (!text) return [];
  const read = readPart(words, at);
  if (read) return [read.value, ...partsFrom(words, said, read.next)];
  const word: SpokenPart[] = isSilent(text) ? [] : [{ kind: "word", text }];
  return [...word, ...partsFrom(words, said, at + 1)];
};

export const readSpoken = (transcript: string): Spoken => {
  const said = wordsSaid(transcript);
  return { said, parts: partsFrom(said.map(foldSearchText), said, 0) };
};
