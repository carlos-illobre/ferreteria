// RF-VP-13, ADR-0059 §1: how wide each column of a sheet is drawn: as in the file, or as its texts ask for; never so narrow
// that a number is cut, nor so wide that one column fills the screen (the whole text is in the row's data).
import type { SheetRow, SheetTab } from "@shared/lists/sheetTypes";
import { isTableRow } from "./sheetCells";

const narrowest = 56;
const widest = 430;
const padding = 26;
// Pixels of a digit or of a letter of the header, and of any other letter (most lists are in capitals).
const narrowLetter = 7.6;
const letter = 9.6;

interface Asked {
  text: number;
  number: number;
}

// A text that goes over the empty cell after it (sheetCells) asks for no width.
const isOverNext = (tab: SheetTab, row: SheetRow, at: number): boolean =>
  at + 1 < tab.columns.length && !row.cells[at + 1] && !isTableRow(tab, row);

// Nor does a row with one text (a letterhead, a group).
const askedOf = (tab: SheetTab): Asked[] => {
  const { rows, columns, head } = tab;
  const asked = columns.map(() => ({ text: 0, number: 0 }));
  rows.slice(head ?? 0).forEach((row, index) => {
    const { cells, numbers } = row;
    if (cells.filter(Boolean).length < 2) return;
    // They come in order: each is looked for once, not in every cell (a sheet may have two million).
    let next = 0;
    const ofText = head !== null && index === 0 ? narrowLetter : letter;
    cells.forEach((cell, at) => {
      const isNumber = numbers[next] === at;
      if (isNumber) next += 1;
      else if (isOverNext(tab, row, at)) return;
      const kind = isNumber ? "number" : "text";
      const column = asked[at] as Asked;
      column[kind] = Math.max(column[kind], cell.length * (isNumber ? narrowLetter : ofText) + padding);
    });
  });
  return asked;
};

export const sheetWidths = (tab: SheetTab): number[] =>
  askedOf(tab).map(({ text, number }, at) => {
    const width = tab.columns[at]?.width ?? text;
    return Math.round(Math.min(Math.max(width, number, narrowest), widest));
  });

// RF-VP-12: on the phone the names take half the screen, in up to three lines, and the rest is a little narrower, so the
// price after the name is in sight.
const phoneName = 186;
const phoneWidest = 230;
const phoneScale = 0.88;

export const phoneSheetWidths = (tab: SheetTab): number[] =>
  sheetWidths(tab).map((width, at) =>
    at === tab.nameColumn ? phoneName : Math.round(Math.min(width * phoneScale, phoneWidest)),
  );
