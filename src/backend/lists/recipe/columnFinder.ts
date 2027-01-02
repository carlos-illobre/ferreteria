// ADR-0067 §1: which column a recipe means, by the titles of the header: where the supplier moves it, it is found.
import type { SheetCell } from "@backend/app/readBook";
import { cellText } from "../cellText";
import { isFilled } from "./cleanCell";
import { RecipeError } from "./recipeError";
import type { Side } from "./reading";
import type { ColumnRef, TextTest } from "./recipeTypes";
import { testText } from "./testText";

export interface HeaderPlace {
  rows: SheetCell[][];
  // The first of its rows, from 0, and how many it has.
  at: number;
  height: number;
  from: number;
  to: number;
}

interface Title {
  row: number;
  column: number;
  text: string;
}

export const titlesIn = ({ rows, at, height, from, to }: HeaderPlace): Title[] =>
  rows
    .slice(at, at + height)
    .flatMap((cells, down) =>
      cells.flatMap((cell, column) =>
        isFilled(cell) && column >= from && column <= to
          ? [{ row: at + down, column, text: cellText(cell) }]
          : [],
      ),
    );

// «Contado» over «Unidad» and «Bulto»: the title that covers a column is the nearest one to its left.
const covers = (
  test: TextTest,
  cells: SheetCell[],
  { column, from }: { column: number; from: number },
): boolean => {
  const at = cells.slice(0, column + 1).findLastIndex((cell) => isFilled(cell));
  return at >= from && testText(test, cells[at]);
};

const isUnder = (test: TextTest, { row, column }: Title, { rows, at, from }: HeaderPlace): boolean =>
  rows.slice(Math.max(0, Math.min(at, row - 1)), row).some((cells) => covers(test, cells, { column, from }));

const written = (ref: ColumnRef): string => JSON.stringify(ref);

const isPlace = (column: number | undefined): column is number => column !== undefined;

const only = (columns: number[], ref: ColumnRef): number | null => {
  if (new Set(columns).size > 1)
    throw new RecipeError(
      `Hay ${columns.length} columnas para ${written(ref)}: elegí una con "nth" o "under".`,
    );
  return columns[0] ?? null;
};

const columnsOf = (
  test: TextTest,
  { under }: Exclude<ColumnRef, string>,
  { titles, header }: { titles: Title[]; header: HeaderPlace },
): number[] =>
  titles
    .filter((one) => testText(test, one.text) && (under === undefined || isUnder(under, one, header)))
    .map(({ column }) => column);

// A list of titles is in order of preference.
const byTitle = (
  ref: Exclude<ColumnRef, string>,
  found: { titles: Title[]; header: HeaderPlace },
): number | null => {
  const tests = [ref.title as TextTest].flat();
  const each = tests.map((test) => columnsOf(test, ref, found));
  if (ref.nth !== undefined)
    return each.map((columns) => columns[(ref.nth as number) - 1]).find(isPlace) ?? null;
  return only(each.find(({ length }) => length > 0) ?? [], ref);
};

export const columnFinder = (header: HeaderPlace): Side["columnOf"] => {
  const titles = titlesIn(header);
  const known = new Map<string, number | null>();
  const resolve = (ref: ColumnRef): number | null => {
    if (typeof ref === "string") return byTitle({ title: ref }, { titles, header });
    return ref.place === undefined ? byTitle(ref, { titles, header }) : header.from + ref.place - 1;
  };
  const columnOf = (ref: ColumnRef): number | null => {
    const key = written(ref);
    const before = known.get(key);
    if (before !== undefined) return before;
    const column = resolve(ref);
    known.set(key, column);
    return column;
  };
  return (ref, isOptional) => {
    const column = columnOf(ref);
    if (column === null && !isOptional)
      throw new RecipeError(
        `No hay columna ${written(ref)} en el encabezado (fila ${header.at + 1}). Títulos: ${titles.map(({ text }) => `«${text}»`).join(", ")}.`,
      );
    return column;
  };
};
