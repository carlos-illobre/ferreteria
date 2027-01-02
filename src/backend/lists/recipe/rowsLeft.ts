// RF-LP-21 ADR-0067 §8: the rows of a book that no table read and look like a product, and the columns with something that gave no datum:
// each one is asked about before anything is imported.
import type { SheetCell } from "@backend/app/readBook";
import { cellText } from "../cellText";
import { isTaken, type Accounts } from "./accounts";
import { isFilled } from "./cleanCell";
import { looksLikeTitles, looksPriced } from "./looksPriced";
import { placeIn, type BookSheet, type Reading } from "./reading";

// A row as the spreadsheet counts them, from 1, with what it says.
export interface SeenRow {
  sheet: string;
  row: number;
  cells: string[];
}

// sheet: no table was found in its sheet; skipped: the recipe skips it; outside: over, under or beside the tables.
// titles: it looks like the header of another table, and the rows under it would be read with the columns of the first one.
export type LeftWhy = "sheet" | "skipped" | "outside" | "titles";
export interface LeftRow extends SeenRow {
  why: LeftWhy;
}

export interface LeftColumn {
  sheet: string;
  // From 0, as in the file.
  column: number;
  title: string | null;
  // The first row, from 1, where it has something.
  row: number;
}

const whyOf = ({ headers, skipped }: Accounts, sheet: BookSheet, at: number): LeftWhy => {
  if (!headers.has(sheet)) return "sheet";
  return skipped.get(sheet)?.has(at) ? "skipped" : "outside";
};

const seen = (sheet: BookSheet, at: number, cells: SheetCell[]): SeenRow => ({
  sheet: sheet.name,
  row: placeIn(sheet, at, 0).row,
  cells: cells.map(cellText),
});

const leftIn = (sheet: BookSheet, accounts: Accounts): LeftRow[] =>
  sheet.rows.flatMap((cells, at) => {
    if (accounts.headers.get(sheet)?.has(at)) return [];
    if (accounts.headers.has(sheet) && looksLikeTitles(cells))
      return [{ ...seen(sheet, at, cells.filter(isFilled)), why: "titles" }];
    const parts = accounts.taken.get(sheet)?.get(at);
    const left: SheetCell[] = cells.filter((cell, column) => isFilled(cell) && !isTaken(parts, column));
    if (!looksPriced(left)) return [];
    const why = whyOf(accounts, sheet, at);
    return [{ ...seen(sheet, at, left), why }];
  });

export const rowsLeft = ({ book, accounts }: Reading): LeftRow[] =>
  book.flatMap((sheet) => leftIn(sheet, accounts));

export const columnsLeft = ({ accounts }: Reading): LeftColumn[] =>
  [...accounts.tables.values()].flatMap(({ sheet, titles, used, filled }) =>
    [...filled]
      .filter(([column]) => !used.has(column))
      .map(([at, rowAt]) => {
        const { tab, row, column } = placeIn(sheet, rowAt, at);
        return { sheet: tab, column, title: titles.get(at) ?? null, row };
      }),
  );
