// ADR-0067 §1: goes over a table of a recipe and gives, one by one, the rows that are data: not the empty ones, the headers, the
// groups nor the ones it says to skip. What each row takes from above (its group, a brand written once) is as of that row.
import type { SheetCell } from "@backend/app/readBook";
import { isFilled } from "./cleanCell";
import { columnFinder, type HeaderPlace } from "./columnFinder";
import { headersAt, isTableSheet } from "./findHeader";
import { holds } from "./holds";
import { RecipeError } from "./recipeError";
import { checkTime, type BookSheet, type Reading, type RecipeRow, type Side } from "./reading";
import { readSource } from "./readSource";
import type { Group, RecipeTable } from "./recipeTypes";

interface Walk {
  reading: Reading;
  table: RecipeTable;
  sheet: BookSheet;
  // The blocks open now: none before the header nor after the table ends.
  sides: Side[];
  // The first row after the last header.
  next: number;
  onSkipped: (row: RecipeRow) => void;
}

const filledIn = (cells: SheetCell[], { from, to }: Side): number[] =>
  cells.flatMap((cell, c) => (c >= from && c <= to && isFilled(cell) ? [c] : []));

const rowOf = ({ reading, sheet, table }: Walk, side: Side, at: number): RecipeRow => {
  const cells = sheet.rows[at] as SheetCell[];
  const filled = filledIn(cells, side);
  checkTime(reading);
  const { decimal = reading.decimal } = table;
  return { reading, sheet, at, cells, side, filled, decimal, code: null };
};

const applyGroup = (walk: Walk, { set, clears = [], allSides }: Group, row: RecipeRow): void => {
  const said = Object.entries(set).map(([name, source]) => [name, readSource(source, row)] as const);
  for (const { groups } of allSides ? walk.sides : [row.side]) {
    clears.forEach((name) => groups.delete(name));
    for (const [name, cell] of said) groups.set(name, cell);
  }
};

const isGroupRow = (walk: Walk, row: RecipeRow): boolean => {
  const groups = (walk.table.groups ?? []).filter(({ when }) => holds(when, row));
  for (const group of groups) applyGroup(walk, group, row);
  if (groups.length) row.side.above.clear();
  return groups.length > 0;
};

// The blocks of a header keep what the ones before it said: it is the same one again, on another page.
const sideOf = (header: HeaderPlace, before: Side | undefined): Side => ({
  ...{ from: header.from, to: header.to, columnOf: columnFinder(header) },
  ...{ groups: before?.groups ?? new Map(), above: before?.above ?? new Map() },
});

// The groups over the first header of a table, if the recipe says there are.
const readAbove = (walk: Walk, until: number): void => {
  const rows = walk.sheet.rows.slice(walk.next, until).keys();
  for (const row of rows) for (const side of walk.sides) isGroupRow(walk, rowOf(walk, side, walk.next + row));
};

// Whether the header is in this row.
const openTable = (walk: Walk, at: number): boolean => {
  const { table, sides: before } = walk;
  const headers = headersAt(table, walk.sheet.rows, at);
  if (!headers.length) return false;
  walk.sides = headers.map((header, index) => sideOf(header, before[index]));
  if (table.groupsAbove && !before.length) readAbove(walk, at);
  walk.next = at + (table.header.rows ?? 1);
  return true;
};

const opensAnother = ({ reading, table, sheet }: Walk, at: number): boolean =>
  reading.tables.some(
    (other) =>
      other !== table && isTableSheet(other, sheet.name) && headersAt(other, sheet.rows, at).length > 0,
  );

const isSkipped = (walk: Walk, row: RecipeRow): boolean => {
  const skips = (walk.table.ignore ?? []).some((rule) => holds(rule, row));
  if (skips) walk.onSkipped(row);
  return skips;
};

// fillDown: the row's own cells count for it.
const keepAbove = ({ side, cells, filled }: RecipeRow): void =>
  filled.forEach((at) => side.above.set(at, cells[at] as SheetCell));

const dataRows = (walk: Walk, at: number): RecipeRow[] => {
  const { stopAt } = walk.table;
  const rows = walk.sides.map((side) => rowOf(walk, side, at)).filter(({ filled }) => filled.length > 0);
  if (stopAt && rows.some((row) => holds(stopAt, row))) {
    walk.sides = [];
    return [];
  }
  const data = rows.filter((row) => !isSkipped(walk, row) && !isGroupRow(walk, row));
  data.forEach(keepAbove);
  return data;
};

const stepRows = (walk: Walk, at: number): RecipeRow[] => {
  if (at < walk.next || openTable(walk, at) || !walk.sides.length) return [];
  if (!opensAnother(walk, at)) return dataRows(walk, at);
  walk.sides = [];
  return [];
};

// How near the book was to have the header, for whoever corrects the recipe.
const missing = ({ header }: RecipeTable, names: string[]): string =>
  names.length
    ? `No se encontró el encabezado ${JSON.stringify(header.titles)} en las hojas ${names.map((name) => `«${name}»`).join(", ")}.`
    : `Ninguna hoja cumple "sheets" del encabezado ${JSON.stringify(header.titles)}.`;

// The rows of each sheet, and whether any has the table.
function* sheetRows(walks: Walk[]): Generator<RecipeRow, boolean> {
  for (const walk of walks) for (const at of walk.sheet.rows.keys()) yield* stepRows(walk, at);
  return walks.some(({ next }) => next > 0);
}

export function* tableRows(
  reading: Reading,
  table: RecipeTable,
  onSkipped: (row: RecipeRow) => void,
): Generator<RecipeRow> {
  const sheets = reading.book.filter(({ name }) => isTableSheet(table, name));
  const walks = sheets.map((sheet): Walk => ({ reading, table, sheet, sides: [], next: 0, onSkipped }));
  const isFound = yield* sheetRows(walks);
  const names = sheets.map(({ name }) => name);
  if (!isFound && !table.optional) throw new RecipeError(missing(table, names));
}
