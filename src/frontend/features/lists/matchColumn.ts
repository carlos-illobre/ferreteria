// RF-VP-16: which column of a row that matches has to be in sight: none when the name has one of the words (it always is,
// RF-VP-12), nor in a row that is no product (its text starts at the first column); else, the first that has one.
import { foldText } from "@modules/es-ar/shared/foldText";
import type { SheetRow, SheetTab } from "@shared/lists/sheetTypes";
import { withoutThousands } from "./sheetMatches";

const hasAny = (cell: string, words: string[]): boolean => {
  const plain = foldText(cell);
  return words.some((word) => plain.includes(word) || withoutThousands(plain).includes(word));
};

const isNameSeen = (cells: string[], nameColumn: number | null, words: string[]): boolean =>
  nameColumn !== null && hasAny(cells[nameColumn] ?? "", words);

export const matchColumn = (tab: SheetTab, at: number, words: string[]): number | null => {
  const row = tab.rows[at] as SheetRow;
  if (tab.head !== null && !row.products) return null;
  if (isNameSeen(row.cells, tab.nameColumn, words)) return null;
  return row.cells.findIndex((cell) => hasAny(cell, words));
};
