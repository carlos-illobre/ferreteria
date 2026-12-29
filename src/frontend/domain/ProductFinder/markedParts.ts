// RF-VE-14: a name in parts, with the words typed marked, so the eye finds why it matched: each at its best place («8» in
// «18x8mm» is the last one), or the singular it was the plural of.
import { foldText } from "@modules/es-ar/shared/foldText";
import { bestPlace } from "./matchQuality";
import { typedWord } from "./typedWord";

export interface NamePart {
  text: string;
  isMarked: boolean;
}

const marksOf = (name: string, words: readonly string[]): boolean[] => {
  const folded = foldText(name);
  const marks = Array.from({ length: name.length }, () => false);
  for (const word of words) {
    const place = bestPlace(folded, typedWord(word));
    if (place) marks.fill(true, place.at, place.at + place.length);
  }
  return marks;
};

export const markedParts = (name: string, words: readonly string[]): NamePart[] => {
  const parts: NamePart[] = [];
  marksOf(name, words).forEach((isMarked, index) => {
    const last = parts.at(-1);
    if (last?.isMarked === isMarked) last.text += name.charAt(index);
    else parts.push({ text: name.charAt(index), isMarked });
  });
  return parts;
};
