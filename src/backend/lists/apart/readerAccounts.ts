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
const rowsUnder = (
  accounts: Accounts,
  table: TableColumns,
  isProduct: (row: number) => boolean,
): LeftRow[] => {
  const { sheet } = table;
  return sheet.rows.flatMap((cells, at) => {
    if (at <= table.at) return [];
    const { row } = placeIn(sheet, at, 0);
    const filled = filledIn(cells);
    if (!isProduct(row)) {
      if (filled.length < 2) return [];
      return [{ sheet: sheet.name, row, cells: filled.map((c) => cellText(cells[c])), why: "outside" }];
    }
    takeRow(accounts, { sheet, at, ...wholeRow });
    table.rows.add(at);
    for (const column of filled) if (!table.filled.has(column)) table.filled.set(column, at);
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
