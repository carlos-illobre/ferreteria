// RF-LP-22 ADR-0067 §5: whether the two programs that open a file agree on all that a list takes from it. Whatever differs counts, except in what is
// not read: a column that gave nothing, or a tab a person said is not needed. Without both, it is not checked.
import type { SheetViewTab } from "@backend/app/sheetView";
import type { LeftColumn, LeftRow } from "../recipe/rowsLeft";
import { columnKey } from "../recipe/tableColumns";
import type { Ruling } from "../settle/causeTypes";
import { compareReaders, type ReaderDifference } from "./compareReaders";
import type { OtherFailure, OtherReading } from "./otherReading";
import type { OtherBook, RawTab } from "./rawTypes";

export type ReadersCheck =
  | { kind: "same" }
  // first: one of them, to show it.
  | { kind: "differ"; count: number; first: ReaderDifference }
  | { kind: "failed"; why: OtherFailure }
  // Nobody asked the second program: a recipe is being tried, and nothing is imported from it.
  | { kind: "trial" };

export interface ReadersToCheck {
  raw: RawTab[];
  seen: SheetViewTab[];
  // null: a trial.
  other: OtherReading | null;
  // What the list did not take.
  leftColumns: LeftColumn[];
  left: LeftRow[];
  rulings: Ruling[];
}

const unneededTabs = (rulings: Ruling[]): Set<string> =>
  new Set(
    rulings
      .filter(({ kind, choice }) => kind === "sheet" && choice.kind === "notNeeded")
      .flatMap(({ titles }) => titles.map(columnKey)),
  );

const isTakenBy = ({ leftColumns, left, rulings }: ReadersToCheck): ((one: ReaderDifference) => boolean) => {
  const columns = new Set(leftColumns.map(({ sheet, column }) => `${column} ${sheet}`));
  const tabs = unneededTabs(rulings);
  // One no table of the recipe is in is asked about first: whoever needs it has the recipe written again.
  for (const { sheet, why } of left) if (why === "sheet") tabs.add(columnKey(sheet));
  return ({ tab, column }) => !columns.has(`${column} ${tab}`) && !tabs.has(columnKey(tab));
};

export const checkReaders = (given: ReadersToCheck): ReadersCheck => {
  const { raw, seen, other } = given;
  if (!other) return { kind: "trial" };
  if (other.kind === "failed") return other;
  const book = JSON.parse(other.text) as OtherBook;
  const found = compareReaders({ raw, seen, other: book }).filter(isTakenBy(given));
  const [first] = found;
  return first ? { kind: "differ", count: found.length, first } : { kind: "same" };
};
