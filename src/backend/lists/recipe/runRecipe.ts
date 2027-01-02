// ADR-0067 §1, RF-LP-01: the app's own engine: a recipe (data) and a book give the supplier's list, with the rows that could not
// be read and why. It has no effects and never runs anything the recipe or the sheet says.
import type { SheetBook } from "@backend/app/readBook";
import type { ParsedList } from "../parsedList";
import { cellText } from "../cellText";
import { foldCell } from "./foldText";
import { newReading, type LookupTable, type Reading, type RecipeRow } from "./reading";
import { readProduct } from "./readProduct";
import { readSource } from "./readSource";
import { holds } from "./holds";
import { RowError } from "./recipeError";
import type { Recipe, RecipeBlock, RecipeLookup } from "./recipeTypes";
import { tableRows } from "./tableRows";
import { testText } from "./testText";

export interface SeenRow {
  sheet: string;
  // As the spreadsheet counts them, from 1.
  row: number;
  cells: string[];
}

export interface RecipeReading {
  list: ParsedList;
  unread: (SeenRow & { reason: string })[];
  // The ones the recipe says to skip: a product among them would be lost in silence.
  skipped: SeenRow[];
}

const seenRow = ({ sheet, at, filled, cells }: RecipeRow): SeenRow => ({
  sheet: sheet.name,
  row: at + 1,
  cells: filled.map((column) => cellText(cells[column])),
});

const nothing = (): void => undefined;

// The same key twice: the last one wins.
const lookupTable = (reading: Reading, lookup: RecipeLookup): LookupTable => {
  const table: LookupTable = new Map();
  for (const row of tableRows(reading, lookup, nothing)) {
    const key = foldCell(readSource(lookup.key, row));
    const values = Object.entries(lookup.values).map(
      ([name, source]) => [name, readSource(source, row)] as const,
    );
    if (key !== "") table.set(key, new Map(values));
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

// A row it can not read goes to the unread ones with its reason.
const readRow = (block: RecipeBlock, row: RecipeRow, read: RecipeReading): void => {
  try {
    read.list.products.push(readProduct(block, row));
  } catch (error) {
    if (!(error instanceof RowError)) throw error;
    read.unread.push({ ...seenRow(row), reason: error.message });
  }
};

const readBlock = (block: RecipeBlock, reading: Reading, read: RecipeReading): void => {
  const skip = (row: RecipeRow): void => void read.skipped.push(seenRow(row));
  for (const row of tableRows(reading, block, skip)) {
    if (block.products && !holds(block.products, row)) skip(row);
    else readRow(block, row, read);
  }
};

// A row that several blocks read (a price by size) and none could is one row.
const rowCount = (rows: SeenRow[]): number =>
  new Set(rows.map(({ sheet, row, cells }) => JSON.stringify([sheet, row, cells]))).size;

export const runRecipe = (recipe: Recipe, book: SheetBook, fileName: string): RecipeReading => {
  const reading = newReading(recipe, book);
  for (const [name, lookup] of Object.entries(recipe.lookups ?? {}))
    reading.lookups.set(name, lookupTable(reading, lookup));
  const { supplier } = recipe;
  const list = { supplier, isWithVat: isWithVatIn(recipe, book, fileName), products: [], unreadRows: 0 };
  const read: RecipeReading = { list, unread: [], skipped: [] };
  for (const block of recipe.blocks) readBlock(block, reading, read);
  // RF-AN-03: the rows the file lost before anyone saw them are unread too (readBook).
  const lost = book.reduce((sum, { lostRows = 0 }) => sum + lostRows, 0);
  read.list.unreadRows = rowCount(read.unread) + lost;
  return read;
};
