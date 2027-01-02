// ADR-0067 §1: whether a cell says what a recipe looks for: equal to a text, or starting, ending, containing or with a pattern.
import type { SheetCell } from "@backend/app/readBook";
import { foldCell } from "./foldText";
import { matchPattern } from "./matchPattern";
import type { TextTest, Texts } from "./recipeTypes";

export const textsOf = (texts: Texts | undefined): string[] =>
  texts === undefined ? [] : typeof texts === "string" ? [texts] : texts;

const some = (texts: Texts | undefined, holds: (text: string) => boolean): boolean =>
  textsOf(texts).some((text) => holds(foldCell(text)));

export const testText = (test: TextTest, cell: SheetCell | undefined): boolean => {
  const text = foldCell(cell);
  if (typeof test === "string" || Array.isArray(test)) return some(test, (one) => one === text);
  const kinds: [Texts | undefined, (one: string) => boolean][] = [
    [test.startsWith, (one) => text.startsWith(one)],
    [test.endsWith, (one) => text.endsWith(one)],
    [test.contains, (one) => text.includes(one)],
  ];
  const hasPattern = textsOf(test.pattern).some((pattern) => matchPattern(pattern, text) !== null);
  return hasPattern || kinds.some(([texts, holds]) => some(texts, holds));
};
