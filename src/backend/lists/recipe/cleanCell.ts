// ADR-0067 §1: what is done to a datum once found, in this order: take a part (extract), take out others (remove, trim) and
// change one value for another (map).
import type { SheetCell } from "@backend/app/readBook";
import { cellText } from "../cellText";
import { foldCell } from "./foldText";
import { matchPattern, type PatternMatch } from "./matchPattern";
import { numberIn } from "./readAmount";
import type { Cleaning, Decimal, Texts } from "./recipeTypes";
import { textsOf } from "./testText";

export const isFilled = (cell: SheetCell | undefined): boolean => cellText(cell) !== "";
const orNull = (text: string): string | null => (text === "" ? null : text);

// The only gap of the pattern, or all that fitted when there are more or none.
const defaultTake = ({ gaps }: PatternMatch): string[] => (gaps.size === 1 ? [...gaps.keys()] : []);

export const pickGaps = (
  found: PatternMatch,
  { take, combine }: { take?: Texts | undefined; combine?: Cleaning["combine"] },
  decimal: Decimal,
): SheetCell => {
  const names = take === undefined ? defaultTake(found) : textsOf(take);
  if (!names.length) return orNull(found.text);
  const taken = names.flatMap((name) => found.gaps.get(name) ?? []);
  if (combine === "multiply") return taken.reduce((total, one) => total * numberIn(one, decimal), 1);
  return orNull(taken.join(" "));
};

// A number cell looked at as a text is written as here.
const written = (cell: SheetCell): string =>
  typeof cell === "number" ? String(cell).replace(".", ",") : cellText(cell);

const extracted = (cell: SheetCell, cleaning: Cleaning, decimal: Decimal): SheetCell => {
  for (const pattern of textsOf(cleaning.extract)) {
    const found = matchPattern(pattern, written(cell), cleaning.whole);
    if (found) return pickGaps(found, cleaning, decimal);
  }
  return null;
};

const withoutPatterns = (cell: SheetCell, patterns: string[]): SheetCell =>
  patterns.reduce((left, pattern) => {
    const text = cellText(left);
    const found = matchPattern(pattern, text);
    return found ? orNull(cellText(`${text.slice(0, found.start)} ${text.slice(found.end)}`)) : left;
  }, cell);

const trimmed = (text: string, signs: string): string => {
  const isOut = (char: string): boolean => char === " " || signs.includes(char);
  const chars = [...text];
  const from = chars.findIndex((char) => !isOut(char));
  return from < 0 ? "" : chars.slice(from, chars.findLastIndex((char) => !isOut(char)) + 1).join("");
};

const mapped = (cell: SheetCell, { map = {}, onlyMapped = false }: Cleaning): SheetCell => {
  const text = foldCell(cell);
  const known = Object.entries(map).find(([from]) => foldCell(from) === text);
  if (known) return known[1];
  return onlyMapped ? null : cell;
};

export const cleanCell = (found: SheetCell, cleaning: Cleaning, decimal: Decimal): SheetCell => {
  if (!isFilled(found)) return null;
  const part = cleaning.extract === undefined ? found : extracted(found, cleaning, decimal);
  const left = withoutPatterns(part, textsOf(cleaning.remove));
  const text = cleaning.trim === undefined ? left : orNull(trimmed(cellText(left), cleaning.trim));
  const cell = mapped(text, cleaning);
  return typeof cell === "number" ? cell : orNull(cellText(cell));
};
