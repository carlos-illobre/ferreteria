// RF-VE-16: whether two words a letter away are surely the same badly written: they sound alike («adhezivo», «siliconna»), or are so
// long that they can be no other («autoperforente»). «conector» and «colector» are two things.
import { likenessRules } from "./likenessRules";

const soundOf = (word: string): string =>
  word
    .replaceAll("h", "")
    .replaceAll("v", "b")
    .replace(/z|c(?=[ei])/g, "s")
    .replace(/(.)\1/g, "$1");

export const isOrdinarySlip = (one: string, other: string): boolean => {
  if (one.length >= likenessRules.sureAnyLetterFrom) return true;
  return one.length >= likenessRules.sureOneLetterFrom && soundOf(one) === soundOf(other);
};
