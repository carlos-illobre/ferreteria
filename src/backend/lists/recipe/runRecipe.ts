// ADR-0067 §1 §8, RF-LP-01 RF-LP-21: the app's own engine: a recipe (data) and a book give the supplier's list, with the rows that
// could not be read and why, and what it left aside. It has no effects and never runs anything the recipe or the sheet says.
import type { SheetBook } from "@backend/app/readBook";
import type { CellPlace, ParsedList } from "../parsedList";
import { cellText } from "../cellText";
import { skipRow, takeRow, type TableColumns } from "./accounts";
import { foldCell } from "./foldText";
import {
  newReading,
  placeIn,
  type LookupRow,
  type LookupTable,
  type Reading,
  type RecipeRow,
} from "./reading";
import { oddRows, type OddRow } from "./oddRows";
import type { DatumFault } from "./placing";
import { readProduct } from "./readProduct";
import { readSource } from "./readSource";
import { holds } from "./holds";
import { RowError } from "./recipeError";
import type { Recipe, RecipeBlock, RecipeLookup } from "./recipeTypes";
import { columnsLeft, rowsLeft, type LeftColumn, type LeftRow, type SeenRow } from "./rowsLeft";
import { tableRows } from "./tableRows";
import { testText } from "./testText";

// product: what could be read of it; null: it has no code or no name.
export interface UnreadRow extends SeenRow {
  reason: string;
  product: ParsedList["products"][number] | null;
  faults: DatumFault[];
}

export interface RecipeReading {
  list: ParsedList;
  unread: UnreadRow[];
  // The ones the recipe says to skip.
  skipped: SeenRow[];
  // RF-LP-21: what looks like a product or a price and nobody read.
  left: LeftRow[];
  leftColumns: LeftColumn[];
  // RF-LP-21: the rows read with their cells out of place.
  odd: OddRow[];
  // The tables found, by their titles.
  tables: TableColumns[];
  // The rows the file lost before anyone saw them (readBook).
  lostRows: number;
}

const seenRow = ({ sheet, at, filled, cells }: RecipeRow): SeenRow => ({
  sheet: sheet.name,
  row: placeIn(sheet, at, 0).row,
  cells: filled.map((column) => cellText(cells[column])),
});

const nothing = (): void => undefined;

const lookupRow = (lookup: RecipeLookup, row: RecipeRow): LookupRow => {
  const { sheet, at, side } = row;
  const cells = new Map<string, CellPlace[]>();
  const values = Object.entries(lookup.values).map(([name, source]) => {
    row.seenCells.length = 0;
    const value = readSource(source, row);
    cells.set(name, [...row.seenCells]);
    return [name, value] as const;
  });
  // Consulted once for the whole table, a column of it is used.
  row.seen.forEach((column) => side.columns.used.add(column));
  return { values: new Map(values), cells, place: { sheet, at, from: side.from, to: side.to } };
};

const isSameRow = (one: LookupRow, other: LookupRow): boolean =>
  [...one.values].every(([name, cell]) => other.values.get(name) === cell);

// The first cell of each column, used or not.
const keepFilled = ({ at, filled, side: { columns } }: RecipeRow): void => {
  for (const column of filled) if (!columns.filled.has(column)) columns.filled.set(column, at);
};

// The same key twice is read once if it says the same; if not, the second one is left, and asked about.
const lookupTable = (reading: Reading, lookup: RecipeLookup): LookupTable => {
  const table: LookupTable = new Map();
  for (const row of tableRows(reading, lookup, nothing)) {
    const key = foldCell(readSource(lookup.key, row));
    keepFilled(row);
    if (key === "") continue;
    const [found, known] = [lookupRow(lookup, row), table.get(key)];
    if (!known) table.set(key, found);
    else if (isSameRow(known, found))
      takeRow(reading.accounts, { ...row.side, sheet: row.sheet, at: row.at });
  }
  return table;
};

// RF-LP-05 RF-LP-06: what the cells say, or the name of the file; the first rule that fits.
const isWithVatIn = ({ isWithVat }: Recipe, book: SheetBook, fileName: string): boolean | null => {
  if (isWithVat === null || typeof isWithVat === "boolean") return isWithVat;
  const { rules, otherwise = null } = isWithVat;
  const says = (pattern: string): boolean =>
    testText({ pattern }, fileName.replaceAll("_", " ")) ||
    book.some(({ rows }) =>
      rows.some((cells) => cells.some((cell) => typeof cell === "string" && testText({ pattern }, cell))),
    );
  const rule = rules.find(({ pattern }) => says(pattern));
  return rule ? rule.value : otherwise;
};

type Read = Pick<RecipeReading, "list" | "unread" | "skipped">;

// A row it can not read goes to the unread ones with its reason.
const readRow = (block: RecipeBlock, row: RecipeRow, read: Read): void => {
  takeRow(row.reading.accounts, { ...row.side, sheet: row.sheet, at: row.at });
  keepFilled(row);
  try {
    const { product, faults } = readProduct(block, row);
    const [fault] = faults;
    row.side.columns.rows.add(row.at);
    if (fault) read.unread.push({ ...seenRow(row), reason: fault.reason, product, faults });
    else read.list.products.push(product);
  } catch (error) {
    if (!(error instanceof RowError)) throw error;
    read.unread.push({ ...seenRow(row), reason: error.message, product: null, faults: [] });
  }
};

const readBlock = (block: RecipeBlock, reading: Reading, read: Read): void => {
  const skip = (row: RecipeRow): void => void read.skipped.push(seenRow(row));
  for (const row of tableRows(reading, block, skip)) {
    if (!block.products || holds(block.products, row)) {
      readRow(block, row, read);
      continue;
    }
    skipRow(reading.accounts, row.sheet, row.at);
    skip(row);
  }
};

// A row that several blocks read (a price by size) and none could is one row.
const rowCount = (rows: SeenRow[]): number =>
  new Set(rows.map(({ sheet, row, cells }) => JSON.stringify([sheet, row, cells]))).size;

// RF-AN-03: the rows the file lost before anyone saw them are unread too (readBook).
export const lostIn = (book: SheetBook): number => book.reduce((sum, { lostRows = 0 }) => sum + lostRows, 0);

export const runRecipe = (recipe: Recipe, book: SheetBook, fileName: string): RecipeReading => {
  const reading = newReading(recipe, book);
  for (const [name, lookup] of Object.entries(recipe.lookups ?? {}))
    reading.lookups.set(name, lookupTable(reading, lookup));
  const { supplier } = recipe;
  const list = { supplier, isWithVat: isWithVatIn(recipe, book, fileName), products: [], unreadRows: 0 };
  const read: Read = { list, unread: [], skipped: [] };
  for (const block of recipe.blocks) readBlock(block, reading, read);
  const lostRows = lostIn(book);
  read.list.unreadRows = rowCount(read.unread) + lostRows;
  const tables = [...reading.accounts.tables.values()];
  const odd = tables.flatMap(oddRows);
  return { ...read, odd, left: rowsLeft(reading), leftColumns: columnsLeft(reading), tables, lostRows };
};
