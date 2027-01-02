// RF-LP-21 ADR-0067 §8: the rows whose cells are not where the others of their table have them: one cell less and the suggested price
// is read as the price. Each column has its kind of cell when nearly all its rows do.
import type { SheetCell } from "@backend/app/readBook";
import { cellText } from "../cellText";
import type { TableColumns } from "./accounts";
import { isFilled } from "./cleanCell";
import { isAmount } from "./looksPriced";
import { placeIn } from "./reading";

export interface OddRow {
  sheet: string;
  row: number;
}

type Kind = "empty" | "code" | "number" | "text";

// With fewer rows, or with more exceptions, a column has no kind.
const fewest = 15;
const share = 0.95;

// A barcode or an inner number is no amount, though it is written with digits.
const kindOf = (cell: SheetCell | undefined): Kind => {
  if (!isFilled(cell)) return "empty";
  if (/^\d{7,}$/.test(cellText(cell))) return "code";
  return isAmount(cell) || cell === 0 ? "number" : "text";
};

const commonKind = (kinds: Kind[]): Kind | null => {
  const count = new Map<Kind, number>();
  for (const kind of kinds) count.set(kind, (count.get(kind) ?? 0) + 1);
  return [...count].find(([, times]) => times >= kinds.length * share)?.[0] ?? null;
};

// Another kind where its column has one; or the last amount of the row missing: what was before it may have moved.
const isOdd = (kinds: Kind[], common: (Kind | null)[]): boolean => {
  const last = common.findLastIndex((kind) => kind !== null && kind !== "empty");
  return common.some((kind, at) => {
    const found = kinds[at] as Kind;
    if (kind === null || kind === found) return false;
    return found !== "empty" || (at === last && kind === "number");
  });
};

export const oddRows = ({ sheet, part, filled, rows, codes }: TableColumns): OddRow[] => {
  const read = [...rows];
  if (read.length < fewest) return [];
  const width = Math.max(...filled.keys()) - part.from + 1;
  const kindsIn = (at: number): Kind[] =>
    Array.from({ length: width }, (_, column) => kindOf(sheet.rows[at]?.[part.from + column]));
  const kinds = read.map(kindsIn);
  const common = Array.from({ length: width }, (_, column) =>
    codes.has(part.from + column) ? null : commonKind(kinds.map((row) => row[column] as Kind)),
  );
  return read.flatMap((at, index) =>
    isOdd(kinds[index] as Kind[], common) ? [{ sheet: sheet.name, row: placeIn(sheet, at, 0).row }] : [],
  );
};
