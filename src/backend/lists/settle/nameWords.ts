// RF-LP-21 ADR-0067 §8: whether two names are of the same product: another number is another size, and with few words in common, another thing.
import { foldCell } from "../recipe/foldText";

const numbersOf = (name: string): string => (foldCell(name).match(/\d+/g) ?? []).sort().join(" ");

export const nameKey = (name: string): string => (foldCell(name).match(/[a-z]+|\d+/g) ?? []).join(" ");

// «torn» is «tornillo», and «x» is not «xenon».
const isWord = (one: string, other: string): boolean => {
  const [short, long] = one.length < other.length ? [one, other] : [other, one];
  return short === long || (short.length >= 3 && long.startsWith(short));
};

// Of how much of it the price is: «por metro», «x docena». Each one by its usual ways of writing it.
const units: [string, RegExp][] = [
  ["metro", /\bm(?:ts?|etros?)\b/],
  ["kilo", /\b(?:kg|kgs|kilos?)\b/],
  ["litro", /\b(?:lts?|litros?)\b/],
  ["docena", /\bdocenas?\b/],
  ["ciento", /\b(?:ciento|cien)\b/],
  ["millar", /\b(?:millar|mil)\b/],
  ["par", /\bpar(?:es)?\b/],
  ["pack", /\b(?:packs?|paquetes?|cajas?|bultos?|blisters?)\b/],
  ["unidad", /\b(?:c\/u|un|uni?d?s?|unidad(?:es)?)\b/],
];
const unitsOf = (name: string): string => {
  const said = foldCell(name);
  return units.flatMap(([unit, test]) => (test.test(said) ? [unit] : [])).join(" ");
};

const joining = new Set(["x", "por", "de", "la", "el", "con", "c", "s"]);
// Without the ones that only join others, nor its units, which were compared already.
const wordsOf = (name: string): string[] => {
  const said = units.reduce((text, [, test]) => text.replace(new RegExp(test, "g"), " "), foldCell(name));
  return (said.match(/[a-z]+/g) ?? []).filter((word) => !joining.has(word));
};

const leastShared = 0.5;

export const isSameName = (one: string, other: string): boolean => {
  if (nameKey(one) === nameKey(other)) return true;
  if (numbersOf(one) !== numbersOf(other) || unitsOf(one) !== unitsOf(other)) return false;
  const [mine, theirs] = [wordsOf(one), wordsOf(other)];
  const shared = mine.filter((word) => theirs.some((another) => isWord(word, another)));
  return shared.length >= Math.max(mine.length, theirs.length) * leastShared;
};
