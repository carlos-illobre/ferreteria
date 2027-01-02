// ADR-0067 §5: the columns a sheet has in the tables its recipe reads, by their titles: one nobody knew may be a new size, a new
// price or a discount, and its products would be lost in silence. Also whether a sheet is of the recipe's format.
import type { SheetBook } from "@backend/app/readBook";
import { titlesIn, type HeaderPlace } from "./columnFinder";
import { headersAt, isTableSheet } from "./findHeader";
import { foldCell } from "./foldText";
import type { Recipe, RecipeTable } from "./recipeTypes";

const months =
  /\b(?:ene(?:ro)?|feb(?:rero)?|mar(?:zo)?|abr(?:il)?|may(?:o)?|jun(?:io)?|jul(?:io)?|ago(?:sto)?|sep?t?(?:iembre)?|oct(?:ubre)?|nov(?:iembre)?|dic(?:iembre)?)\b/g;
const days = /\b\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}\b/g;
const years = /\b20\d\d\b/g;

// A title that says when («Precio agosto», «Vigente 14/8/2026») is the same one the next month.
export const columnKey = (title: string): string =>
  foldCell(title).replace(days, "#").replace(months, "#").replace(years, "#");

const headersIn = (table: RecipeTable, book: SheetBook): HeaderPlace[] =>
  book
    .filter(({ name }) => isTableSheet(table, name))
    .flatMap(({ rows }) => rows.flatMap((_, at) => headersAt(table, rows, at)));

const tablesOf = ({ blocks, lookups = {} }: Recipe): RecipeTable[] => [...blocks, ...Object.values(lookups)];

// Each title once, as the sheet writes it.
export const tableColumns = (recipe: Recipe, book: SheetBook): string[] => {
  const titles = tablesOf(recipe).flatMap((table) => headersIn(table, book).flatMap(titlesIn));
  return [...new Map(titles.map(({ text }) => [columnKey(text), text])).values()];
};

export const newColumns = (found: string[], known: string[]): string[] => {
  const keys = new Set(known.map(columnKey));
  return found.filter((title) => !keys.has(columnKey(title)));
};

// The sheet has every table of the recipe that is not optional.
export const isOfFormat = (recipe: Recipe, book: SheetBook): boolean =>
  tablesOf(recipe).every((table) => table.optional || headersIn(table, book).length > 0);
