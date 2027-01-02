// ADR-0067 §1: a source says where a datum of a row comes from: a column, the last group row, a note of the sheet, another
// table… The answer is a plain cell, already clean.
import type { SheetCell } from "@backend/app/readBook";
import { cellText } from "../cellText";
import type { CellPlace } from "../parsedList";
import { takeRow, wholeRow } from "./accounts";
import { cleanCell, isFilled, pickGaps } from "./cleanCell";
import { foldCell } from "./foldText";
import { holds } from "./holds";
import { matchPattern, type PatternMatch } from "./matchPattern";
import { packFromPrices } from "./packFromPrices";
import { amountOrNull } from "./readAmount";
import { checkTime, placeIn, type RecipeRow } from "./reading";
import type { Source, SourceSpec } from "./recipeTypes";
import { testText } from "./testText";

type Origins = Required<
  Pick<
    SourceSpec,
    "column" | "group" | "lookup" | "find" | "firstOf" | "join" | "template" | "packFromPrices"
  >
>;
type Origin<Name extends keyof Origins> = (
  given: Origins[Name],
  row: RecipeRow,
  spec: SourceSpec,
) => SheetCell;

// -1: an optional column that is not there.
const placeOf = (ref: Origins["column"], { side }: RecipeRow, optional?: boolean): number =>
  side.columnOf(ref, optional) ?? -1;

const column: Origin<"column"> = (ref, row, { fillDown, optional }) => {
  const { side, cells } = row;
  const at = placeOf(ref, row, optional);
  row.seen.add(at);
  if (isFilled(cells[at])) row.seenCells.push(placeIn(row.sheet, row.at, at));
  return (fillDown ? side.above.get(at) : cells[at]) ?? null;
};

const keepFar = ({ seenCells, farCells }: RecipeRow, cells: CellPlace[] = []): void => {
  seenCells.push(...cells);
  farCells.push(...cells);
};

// By the product's code, or by what the recipe says (its group).
const lookup: Origin<"lookup"> = (name, row, { by, value }) => {
  const key = foldCell(by === undefined ? row.code : readSource(by, row));
  const found = row.reading.lookups.get(name)?.get(key);
  if (!found) return null;
  takeRow(row.reading.accounts, found.place);
  keepFar(row, found.cells.get(value as string));
  return found.values.get(value as string) ?? null;
};

// The first cell of the sheet (or of another) with the pattern: a note says it once for the whole list.
const findNote = (
  { reading, sheet }: RecipeRow,
  { pattern, sheet: where }: Origins["find"],
): PatternMatch | null => {
  const sheets = where === undefined ? [sheet] : reading.book.filter(({ name }) => testText(where, name));
  const rows = sheets.flatMap((one) => [...one.rows.entries()].map(([at, cells]) => ({ one, at, cells })));
  for (const { one, at, cells } of rows) {
    checkTime(reading);
    const found = cells.find((cell) => typeof cell === "string" && matchPattern(pattern, cell));
    if (typeof found !== "string") continue;
    takeRow(reading.accounts, { sheet: one, at, ...wholeRow });
    return matchPattern(pattern, found);
  }
  return null;
};

const find: Origin<"find"> = (note, row) => {
  const key = JSON.stringify([note, note.sheet === undefined ? row.sheet.name : null]);
  const { found } = row.reading;
  if (!found.has(key)) found.set(key, findNote(row, note));
  const known = found.get(key);
  return known ? pickGaps(known, note, row.decimal) : null;
};

// One that is there in case another is empty is used, though no row needed it (RF-LP-21).
const markUsed = (sources: Source[], { side }: RecipeRow): void => {
  for (const source of sources) {
    const ref = typeof source === "string" ? source : source.column;
    const at = ref === undefined ? null : side.columnOf(ref, true);
    if (at !== null) side.columns.used.add(at);
  }
};

const firstOf: Origin<"firstOf"> = (sources, row) => {
  markUsed(sources, row);
  for (const source of sources) {
    const cell = readSource(source, row);
    if (isFilled(cell)) return cell;
  }
  return null;
};

const join: Origin<"join"> = (sources, row, { separator = " " }) =>
  sources
    .map((source) => cellText(readSource(source, row)))
    .filter(Boolean)
    .join(separator);

const pesos = new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const gapText = (cell: SheetCell, isMoney: boolean, { decimal }: RecipeRow): string | null => {
  if (!isMoney) return typeof cell === "number" ? String(cell).replace(".", ",") : cell;
  const amount = amountOrNull(cell, decimal);
  return amount === null ? null : pesos.format(amount);
};

// A note put together with several data («x {u} un. $ {p:money} c/u»); without one of them, none.
const template: Origin<"template"> = ({ text, with: parts, when }, row) => {
  if (when && !holds(when, row)) return null;
  let isComplete = true;
  const written = text.replace(/\{([a-zA-Z0-9]+)(:money)?\}/g, (_, name: string, money?: string) => {
    const said = gapText(readSource(parts[name] as Source, row), money !== undefined, row);
    isComplete &&= said !== null;
    return said ?? "";
  });
  return isComplete ? written : null;
};

const pack: Origin<"packFromPrices"> = (prices, row) => {
  const [packE4, unitE4] = [prices.pack, prices.unit].map((price) =>
    Math.round(Number(amountOrNull(readSource(price, row), row.decimal)) * 10_000),
  ) as [number, number];
  return packFromPrices(packE4, unitE4);
};

const origins: { [Name in keyof Origins]: Origin<Name> } = {
  ...{ column, group: (name, { side }) => side.groups.get(name) ?? null },
  ...{ lookup, find, firstOf, join, template, packFromPrices: pack },
};
const originNames = Object.keys(origins) as (keyof Origins)[];

const originOf = (spec: SourceSpec, row: RecipeRow): SheetCell => {
  if (spec.sheetName) return row.sheet.name;
  const name = originNames.find((one) => spec[one] !== undefined);
  if (name === undefined) return spec.constant as SheetCell;
  return (origins[name] as Origin<typeof name>)(spec[name] as never, row, spec);
};

export function readSource(source: Source, row: RecipeRow): SheetCell {
  const spec = typeof source === "string" ? { column: source } : source;
  checkTime(row.reading);
  return cleanCell(originOf(spec, row), spec, row.decimal);
}
