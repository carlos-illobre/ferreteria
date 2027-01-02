// ADR-0067 §1: a table starts at the row with its titles, in whatever sheet and at whatever height; side by side, once for each
// block.
import type { SheetCell } from "@backend/app/readBook";
import { titlesIn, type HeaderPlace } from "./columnFinder";
import type { RecipeTable, TextTest } from "./recipeTypes";
import { testText } from "./testText";

const hasAll = (titles: TextTest[], header: HeaderPlace): boolean => {
  const texts = titlesIn(header).map(({ text }) => text);
  return titles.every((title) => texts.some((text) => testText(title, text)));
};

export const isTableSheet = ({ sheets = {} }: RecipeTable, name: string): boolean => {
  const { only, except } = sheets;
  return (only === undefined || testText(only, name)) && (except === undefined || !testText(except, name));
};

// The header of the table in this row, one place for each block; none: the row is not it. Most rows are products: they are
// left at the first title.
export const headersAt = (table: RecipeTable, rows: SheetCell[][], at: number): HeaderPlace[] => {
  const { titles, rows: height = 1 } = table.header;
  const starts = (rows[at] as SheetCell[]).flatMap((cell, column) =>
    typeof cell === "string" && testText(titles[0] as TextTest, cell) ? [column] : [],
  );
  const places = table.sideBySide
    ? starts.map((from, index) => ({ from, to: (starts.concat(Infinity)[index + 1] as number) - 1 }))
    : starts.slice(0, 1).map(() => ({ from: 0, to: Infinity }));
  return places.map((place) => ({ rows, at, height, ...place })).filter((header) => hasAll(titles, header));
};
