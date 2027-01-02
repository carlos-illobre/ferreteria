// ADR-0067 §1: what a recipe's reading of a sheet carries along: the book, the tables it consults and until when.
import type { SheetBook, SheetCell } from "@backend/app/readBook";
import { newAccounts, type Accounts, type TableColumns } from "./accounts";
import type { PatternMatch } from "./matchPattern";
import type { CellPlace } from "../parsedList";
import { RecipeError } from "./recipeError";
import type { ColumnRef, Decimal, Recipe, RecipeTable } from "./recipeTypes";

export type BookSheet = SheetBook[number];

// The rows of a table consulted by a key (the offers, by the code).
export interface LookupRow {
  values: Map<string, SheetCell>;
  // The cells each value came from.
  cells: Map<string, CellPlace[]>;
  // Where it is: asked for, it is read (RF-LP-21).
  place: { sheet: BookSheet; at: number; from: number; to: number };
}
export type LookupTable = Map<string, LookupRow>;

export interface Reading {
  book: SheetBook;
  decimal: Decimal;
  // Every table of the recipe: the header of one ends the others.
  tables: RecipeTable[];
  lookups: Map<string, LookupTable>;
  found: Map<string, PatternMatch | null>;
  accounts: Accounts;
  // How each column writes its decimals, once proved (provedDecimal).
  decimals: Map<string, Decimal>;
  // RNF-30: when it gives up (performance.now): a sheet made to harm must not hold the server.
  until: number;
}

// A table of the sheet, or one of its blocks side by side: its columns, and what its group rows said.
export interface Side {
  from: number;
  columnOf: (ref: ColumnRef, isOptional?: boolean) => number | null;
  to: number;
  groups: Map<string, SheetCell>;
  columns: TableColumns;
  // The last cell filled in each column since the last group row (fillDown).
  above: Map<number, SheetCell>;
}

export interface RecipeRow {
  reading: Reading;
  sheet: BookSheet;
  // From 0.
  at: number;
  cells: SheetCell[];
  side: Side;
  // The places of its cells with something, inside its side.
  filled: number[];
  decimal: Decimal;
  // The columns the datum being read came from.
  seen: Set<number>;
  // The same with their place in the file, also the ones of another table.
  seenCells: CellPlace[];
  // And only the ones of another table.
  farCells: CellPlace[];
  // The product's code, once read: what a lookup is asked by.
  code: string | null;
}

// A row and a column as the file has them: the sheet may start further down or to the right.
export const placeIn = ({ name, start }: BookSheet, at: number, column: number): CellPlace => ({
  tab: name,
  row: at + 1 + (start?.row ?? 0),
  column: column + (start?.column ?? 0),
});

// The longest real lists (products.total, 50,000) take a little over a second.
export const mostReadingMs = 10_000;

export const newReading = (recipe: Recipe, book: SheetBook): Reading => ({
  book,
  decimal: recipe.decimal ?? "auto",
  tables: [...Object.values(recipe.lookups ?? {}), ...recipe.blocks],
  lookups: new Map(),
  found: new Map(),
  accounts: newAccounts(),
  decimals: new Map(),
  until: performance.now() + mostReadingMs,
});

// Asked at every row and every datum.
export const checkTime = ({ until }: Reading): void => {
  if (performance.now() > until)
    throw new RecipeError("La planilla tarda demasiado en leerse con esta receta.");
};
