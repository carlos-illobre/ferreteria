// CU-10 RF-VE-05 RF-GE-09, ADR-0034 §9: which line of a page read again is one read before, by its place in the page and by what it
// says. Sure, one of the two is enough; in doubt both stay, said to be looked at: never one hidden that may be another sale.
import { foldSearchText } from "@shared/catalog/foldSearchText";
import { isOneLetterAway } from "@shared/likeness/isOneLetterAway";
import type { NotebookLine } from "@shared/sales/types";

// A line read, and its place in the page.
export interface PlacedLine {
  line: NotebookLine;
  at: number;
}

interface Said {
  words: string[];
  numbers: string;
}

const kept = new WeakMap<NotebookLine, Said>();

// Without what two readings of one line write each in its way: case, accents, spaces, the dot of the thousands («3.500»). Not the
// decimals: 2,5 mm is another cable than 25 mm.
const saidOf = (line: NotebookLine): Said => {
  const text = foldSearchText(line.written)
    .replace(/(?<=\d)[.,](?=\d{3}(?!\d))/g, "")
    .replace(/(?<=\d),(?=\d)/g, ".");
  const said = kept.get(line) ?? {
    words: Array.from(text.matchAll(/\p{L}+/gu), String),
    numbers: Array.from(text.matchAll(/\p{N}+(?:\.\p{N}+)*/gu), String).join(" "),
  };
  kept.set(line, said);
  return said;
};

const isSame = (one: Said, other: Said): boolean =>
  one.numbers === other.numbers && one.words.join("") === other.words.join("");

// In a short word a letter is the whole difference: «llave T 10», «llave L 10».
const shortWord = 3;
const isSlip = (one: string, other = ""): boolean =>
  one === other || (Math.min(one.length, other.length) > shortWord && isOneLetterAway(one, other));

const hasSameAmounts = (one: NotebookLine, other: NotebookLine): boolean =>
  one.quantity === other.quantity && one.price === other.price;

// The same numbers and amounts, and every word but for a letter.
const isSlightlyOff = (one: NotebookLine, other: NotebookLine): boolean => {
  const [a, b] = [saidOf(one), saidOf(other)];
  return (
    hasSameAmounts(one, other) &&
    a.numbers === b.numbers &&
    a.words.length === b.words.length &&
    a.words.every((word, at) => isSlip(word, b.words[at]))
  );
};

const isSameLine = (one: NotebookLine, other: NotebookLine): boolean => isSame(saidOf(one), saidOf(other));

const farthest = 2;
// The surest first. A line skipped before moves the ones under it a place or two.
const sureWays: { apart: number; isTwin: typeof isSameLine }[] = [
  { apart: 0, isTwin: isSameLine },
  { apart: 1, isTwin: isSameLine },
  { apart: 0, isTwin: isSlightlyOff },
  { apart: farthest, isTwin: isSameLine },
];

// For each line, the one read before that it surely is, once each.
export const sureTwins = <T extends PlacedLine>(
  before: readonly T[],
  lines: readonly NotebookLine[],
): (T | undefined)[] => {
  const twins = lines.map((): T | undefined => undefined);
  const free = new Set(before);
  const pair = (line: NotebookLine, at: number, { apart, isTwin }: (typeof sureWays)[number]): void => {
    const twin = [...free].find((one) => Math.abs(one.at - at) === apart && isTwin(one.line, line));
    if (!twin || twins[at]) return;
    twins[at] = twin;
    free.delete(twin);
  };
  for (const way of sureWays) lines.forEach((line, at) => pair(line, at, way));
  return twins;
};

const hasHalfTheWords = (one: NotebookLine, other: NotebookLine): boolean => {
  const [a, b] = [saidOf(one).words, saidOf(other).words];
  const shared = a.filter((word) => b.some((each) => isSlip(word, each))).length;
  return shared > 0 && shared * 2 >= Math.max(a.length, b.length);
};

// Whether another photo is of the same page: half of its lines, or of the ones read before, are there. If not, it is of another one.
export const isSamePage = (
  before: readonly PlacedLine[],
  twins: readonly (PlacedLine | undefined)[],
): boolean => twins.filter(Boolean).length * 2 >= Math.min(before.length, twins.length);

// Of a page that seems another: by what it says, not by its place.
export const isLikeOne = (line: NotebookLine, before: readonly PlacedLine[]): boolean =>
  before.some((one) => isSameLine(one.line, line) || isSlightlyOff(one.line, line));

// Whether a line with no sure twin may still be one of the ones left: the same place, or the same words or amounts near it.
export const mayBeRepeated = ({ line, at }: PlacedLine, left: readonly PlacedLine[]): boolean =>
  left.some((one) => {
    const apart = Math.abs(one.at - at);
    return [
      apart === 0,
      isSameLine(one.line, line),
      apart <= farthest && hasHalfTheWords(one.line, line),
      apart === 1 && line.price !== null && hasSameAmounts(one.line, line),
    ].some(Boolean);
  });
