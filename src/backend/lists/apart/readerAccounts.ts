// RF-LP-21 ADR-0067 §6 §8: an old reader says its products and nothing else. What it did not take of the sheet is found here, as for a recipe: the
// rows that are no product, the columns it does not know, and the cells out of place.
import type { SheetBook } from "@backend/app/readBook";
import type { ParserContract } from "../parserContract";
import {
  newAccounts,
  tableAt,
  takeHeader,
  takeRow,
  wholeRow,
  type Accounts,
  type TableColumns,
} from "../recipe/accounts";
import { isFilled } from "../recipe/cleanCell";
import { foldCell } from "../recipe/foldText";
import { oddRows } from "../recipe/oddRows";
import { placeIn, type BookSheet } from "../recipe/reading";
import type { RecipeReading } from "../recipe/runRecipe";
import { columnsLeft, rowsLeft, type LeftRow } from "../recipe/rowsLeft";
import { cellText } from "../cellText";

export type KnownFormat = Pick<ParserContract, "titles" | "otherTabs" | "codeTitle">;

type Left = Pick<RecipeReading, "left" | "leftColumns" | "odd" | "tables">;

const headerAt = (sheet: BookSheet, { titles }: KnownFormat): number =>
  sheet.rows.findIndex((cells) => {
    const own = new Set(cells.map(foldCell));
    return titles.every((title) => own.has(foldCell(title)));
  });

// Its columns: the ones of the format are known, whatever the reader makes of them.
const tableOf = (accounts: Accounts, sheet: BookSheet, format: KnownFormat): TableColumns | null => {
  const at = headerAt(sheet, format);
  if (at < 0) return null;
  takeHeader(accounts, { sheet, at, ...wholeRow });
  const cells = sheet.rows[at] as BookSheet["rows"][number];
  const titles = new Map(cells.flatMap((cell, c) => (isFilled(cell) ? [[c, cellText(cell)] as const] : [])));
  const table = tableAt(accounts, { sheet, at, height: 1, part: wholeRow }, () => titles);
  const known = new Set(format.titles.map(foldCell));
  for (const [column, title] of titles) {
    if (known.has(foldCell(title))) table.used.add(column);
    if (foldCell(title) === foldCell(format.codeTitle)) table.codes.add(column);
  }
  return table;
};

const filledIn = (cells: BookSheet["rows"][number]): number[] =>
  cells.flatMap((cell, column) => (isFilled(cell) ? [column] : []));

// A row with only one thing is a group; with more, it is a product nobody read.
const leftRow = ({ sheet }: TableColumns, at: number): LeftRow[] => {
  const cells = sheet.rows[at] as BookSheet["rows"][number];
  const filled = filledIn(cells).map((column) => cellText(cells[column]));
  const { row } = placeIn(sheet, at, 0);
  return filled.length < 2 ? [] : [{ sheet: sheet.name, row, cells: filled, why: "outside" }];
};

const takeProduct = (accounts: Accounts, { sheet, rows, filled }: TableColumns, at: number): void => {
  takeRow(accounts, { sheet, at, ...wholeRow });
  rows.add(at);
  for (const column of filledIn(sheet.rows[at] as BookSheet["rows"][number]))
    if (!filled.has(column)) filled.set(column, at);
};

const rowsUnder = (
  accounts: Accounts,
  table: TableColumns,
  isProduct: (row: number) => boolean,
): LeftRow[] => {
  const { sheet, at: head } = table;
  return sheet.rows.flatMap((_, at) => {
    if (at <= head) return [];
    if (!isProduct(placeIn(sheet, at, 0).row)) return leftRow(table, at);
    takeProduct(accounts, table, at);
    return [];
  });
};

// productRows: of each tab, the rows from 1 with the code of a product it read.
export const readerLeft = (
  book: SheetBook,
  format: KnownFormat,
  productRows: Map<string, Set<number>>,
): Left => {
  const accounts = newAccounts();
  const under = book.flatMap((sheet) => {
    const table = tableOf(accounts, sheet, format);
    const isProduct = (row: number): boolean => productRows.get(sheet.name)?.has(row) ?? false;
    return table ? rowsUnder(accounts, table, isProduct) : [];
  });
  const tables = [...accounts.tables.values()];
  const found = rowsLeft({ book: book.filter(({ name }) => !format.otherTabs.includes(name)), accounts });
  const known = new Set(found.map(({ sheet, row }) => `${row} ${sheet}`));
  const left = [...found, ...under.filter(({ sheet, row }) => !known.has(`${row} ${sheet}`))];
  return { left, leftColumns: columnsLeft({ accounts }), odd: tables.flatMap(oddRows), tables };
};
