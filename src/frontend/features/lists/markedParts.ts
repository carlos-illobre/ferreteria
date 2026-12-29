// RF-VP-16: a cell's text in pieces, the ones that match what is searched apart; a number found without its thousands is
// marked whole.
import { foldText } from "@modules/es-ar/shared/foldText";
import { hidesDigits } from "./hidesDigits";
import type { DrawnCell } from "./sheetCells";
import { withoutThousands } from "./sheetMatches";

export interface MarkedPart {
  text: string;
  isMarked: boolean;
}

const markWord = (marks: boolean[], plain: string, word: string): void => {
  for (let at = plain.indexOf(word); at >= 0; at = plain.indexOf(word, at + word.length))
    marks.fill(true, at, at + word.length);
};

const marksOf = ({ text, isNumber }: DrawnCell, words: string[]): boolean[] => {
  const plain = foldText(text);
  const isWhole =
    isNumber && words.some((word) => !plain.includes(word) && withoutThousands(plain).includes(word));
  const marks = new Array<boolean>(text.length).fill(isWhole);
  // A letter that folds into two would move every mark after it.
  if (plain.length === text.length) for (const word of words) markWord(marks, plain, word);
  return marks;
};

// With the eye closed, a price is neither cut nor marked: its pieces would tell where the searched digits are (RF-VP-15).
export const isMarkable = ({ text, isNumber }: DrawnCell, isPrivate: boolean): boolean =>
  !isPrivate || !hidesDigits(text, isNumber);

export const markedParts = (cell: DrawnCell, words: string[]): MarkedPart[] => {
  const parts: MarkedPart[] = [];
  marksOf(cell, words).forEach((isMarked, at) => {
    const last = parts.at(-1);
    if (last?.isMarked === isMarked) last.text += cell.text.charAt(at);
    else parts.push({ text: cell.text.charAt(at), isMarked });
  });
  return parts;
};
