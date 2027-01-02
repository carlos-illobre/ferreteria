// RF-AN-03 RF-LP-21 ADR-0067 §8: which mark the decimals of a column have, proved by its own cells: enough texts that can only be
// one thing, and none that can only be the other. Without that proof «853.120» is not read: a person says what it is.
import type { SheetCell } from "@backend/app/readBook";
import type { CellPlace } from "../parsedList";
import type { Reading } from "./reading";
import { decimalsOf } from "./readAmount";
import type { Decimal } from "./recipeTypes";

// A stray cell proves nothing.
const fewest = 3;

const provedBy = (cells: SheetCell[]): Decimal => {
  const count = { ",": 0, ".": 0 };
  for (const cell of cells) {
    const mark = typeof cell === "string" ? decimalsOf(cell) : null;
    if (mark) count[mark] += 1;
  }
  if (count["."] === 0 && count[","] >= fewest) return ",";
  return count[","] === 0 && count["."] >= fewest ? "." : "auto";
};

const columnDecimal = ({ book, decimals }: Reading, { tab, column }: CellPlace): Decimal => {
  const key = `${column} ${tab}`;
  const known = decimals.get(key);
  if (known) return known;
  const cells = book
    .filter(({ name }) => name === tab)
    .flatMap(({ rows, start }) => rows.map((row) => row[column - (start?.column ?? 0)] ?? null));
  const proved = provedBy(cells);
  decimals.set(key, proved);
  return proved;
};

export const provedDecimal = (reading: Reading, cells: CellPlace[]): Decimal => {
  const found = new Set(cells.map((cell) => columnDecimal(reading, cell)));
  const [only = "auto"] = found;
  return found.size === 1 ? only : "auto";
};
