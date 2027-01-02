// RF-LP-21 ADR-0067 §8: nothing of a sheet is left aside in silence: what a reading took of it, cell by cell and column by column, to
// know afterwards what it did not (rowsLeft, columnsLeft).
import type { BookSheet } from "./reading";

// Some cells of a row, both included.
export interface RowPart {
  from: number;
  to: number;
}

// A table under one header: the title of each column, which ones gave a datum, and which brought something all the same.
export interface TableColumns {
  sheet: BookSheet;
  // Its header's row and its columns, from 0.
  at: number;
  height: number;
  part: RowPart;
  titles: Map<number, string>;
  used: Set<number>;
  // The ones with the code: «009771» among texts is a code all the same.
  codes: Set<number>;
  // The rows read as products, from 0.
  rows: Set<number>;
  // The first row, from 0, where each column has something.
  filled: Map<number, number>;
}

export interface Accounts {
  taken: Map<BookSheet, Map<number, RowPart[]>>;
  // The rows the recipe says to skip.
  skipped: Map<BookSheet, Set<number>>;
  // The rows of the headers; a sheet without any has no table.
  headers: Map<BookSheet, Set<number>>;
  tables: Map<string, TableColumns>;
}

export const newAccounts = (): Accounts => ({
  taken: new Map(),
  skipped: new Map(),
  headers: new Map(),
  tables: new Map(),
});

const entry = <Key, Value>(map: Map<Key, Value>, key: Key, make: () => Value): Value => {
  const known = map.get(key);
  if (known !== undefined) return known;
  const made = make();
  map.set(key, made);
  return made;
};

export const wholeRow: RowPart = { from: 0, to: Infinity };

// Some cells of a row of a sheet, from 0.
export interface PartOfRow extends RowPart {
  sheet: BookSheet;
  at: number;
}

export const takeRow = ({ taken }: Accounts, { sheet, at, from, to }: PartOfRow): void => {
  const rows = entry(taken, sheet, () => new Map<number, RowPart[]>());
  entry(rows, at, () => []).push({ from, to });
};

export const takeHeader = (accounts: Accounts, part: PartOfRow): void => {
  entry(accounts.headers, part.sheet, () => new Set<number>()).add(part.at);
  takeRow(accounts, part);
};

export const skipRow = ({ skipped }: Accounts, sheet: BookSheet, at: number): void =>
  void entry(skipped, sheet, () => new Set<number>()).add(at);

// Several blocks of a recipe read the same table (a price by size): what one uses is used.
export const tableAt = (
  { tables }: Accounts,
  { sheet, at, height, part }: Pick<TableColumns, "sheet" | "at" | "height" | "part">,
  titles: () => Map<number, string>,
): TableColumns =>
  entry(tables, JSON.stringify([sheet.name, at, part.from]), () => ({
    ...{ sheet, at, height, part },
    titles: titles(),
    used: new Set<number>(),
    codes: new Set<number>(),
    rows: new Set<number>(),
    filled: new Map<number, number>(),
  }));

export const isTaken = (parts: RowPart[] | undefined, column: number): boolean =>
  (parts ?? []).some(({ from, to }) => column >= from && column <= to);
