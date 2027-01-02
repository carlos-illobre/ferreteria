// ADR-0067 §1: a condition of a recipe over a row: which ones are groups, which ones are skipped, when a note goes.
import type { SheetCell } from "@backend/app/readBook";
import { cellText } from "../cellText";
import { isFilled } from "./cleanCell";
import { amountOrNull } from "./readAmount";
import type { RecipeRow } from "./reading";
import { readSource } from "./readSource";
import type { ColumnRef, Rule, Source } from "./recipeTypes";
import { testText } from "./testText";

const kinds: Record<NonNullable<Rule["is"]>, (cell: SheetCell, isNumber: boolean) => boolean> = {
  empty: (cell) => !isFilled(cell),
  filled: isFilled,
  number: (_, isNumber) => isNumber,
  text: (cell, isNumber) => isFilled(cell) && !isNumber,
};

const isOnlyFilled = (refs: ColumnRef[], { side, filled }: RecipeRow): boolean => {
  const places = refs.map((ref) => side.columnOf(ref));
  return filled.length === places.length && places.every((at) => at !== null && filled.includes(at));
};

// What is no number compares with nothing.
const isBelow = (one: number | null, other: number | null): boolean =>
  one !== null && other !== null && one < other;

const comparesWell = ({ lessThan, greaterThan }: Rule, cell: SheetCell, row: RecipeRow): boolean => {
  const amount = (given: SheetCell): number | null => amountOrNull(given, row.decimal);
  return (
    (lessThan === undefined || isBelow(amount(cell), amount(readSource(lessThan, row)))) &&
    (greaterThan === undefined || isBelow(amount(readSource(greaterThan, row)), amount(cell)))
  );
};

const isAsSaid = ({ is, text }: Rule, cell: SheetCell, { decimal }: RecipeRow): boolean => {
  const isKind = is === undefined || kinds[is](cell, amountOrNull(cell, decimal) !== null);
  return isKind && (text === undefined || (isFilled(cell) && testText(text, cell)));
};

const valueHolds = (rule: Rule, source: Source, row: RecipeRow): boolean => {
  const cell = readSource(source, row);
  return isAsSaid(rule, cell, row) && comparesWell(rule, cell, row);
};

const rowText = ({ filled, cells }: RecipeRow): string => filled.map((at) => cellText(cells[at])).join(" ");

const plainHolds = (rule: Rule, row: RecipeRow): boolean => {
  if (rule.sheet !== undefined) return testText(rule.sheet, row.sheet.name);
  if (rule.row !== undefined) return testText(rule.row, rowText(row));
  if (rule.onlyFilled) return isOnlyFilled(rule.onlyFilled, row);
  return valueHolds(rule, rule.value as Source, row);
};

export function holds(rule: Rule, row: RecipeRow): boolean {
  if (rule.all) return rule.all.every((one) => holds(one, row));
  if (rule.any) return rule.any.some((one) => holds(one, row));
  return rule.not ? !holds(rule.not, row) : plainHolds(rule, row);
}
