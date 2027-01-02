// RF-LP-21 ADR-0067 §8: whether two names are of the same product: another number is another size, and with few words in common, another thing.
import { foldCell } from "../recipe/foldText";

const wordsOf = (name: string): string[] => foldCell(name).match(/[a-z]+/g) ?? [];
const numbersOf = (name: string): string => (foldCell(name).match(/\d+/g) ?? []).sort().join(" ");

export const nameKey = (name: string): string => (foldCell(name).match(/[a-z]+|\d+/g) ?? []).join(" ");

// «torn» is «tornillo», and «x» is not «xenon».
const isWord = (one: string, other: string): boolean => {
  const [short, long] = one.length < other.length ? [one, other] : [other, one];
  return short === long || (short.length >= 3 && long.startsWith(short));
};

const leastShared = 0.5;

export const isSameName = (one: string, other: string): boolean => {
  if (nameKey(one) === nameKey(other)) return true;
  if (numbersOf(one) !== numbersOf(other)) return false;
  const [mine, theirs] = [wordsOf(one), wordsOf(other)];
  const shared = mine.filter((word) => theirs.some((another) => isWord(word, another)));
  return shared.length >= Math.max(mine.length, theirs.length) * leastShared;
};
