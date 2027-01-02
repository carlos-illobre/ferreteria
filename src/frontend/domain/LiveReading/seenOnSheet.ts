// ADR-0034 §9: the lines of the last paper read whose rows are still on the sheet.
import type { Sheet } from "./paperOnSheet";
import type { ReadLine, SeenLine, SheetRow } from "./readLines";

export const seenOnSheet = <L extends ReadLine, R extends SheetRow>({
  rows,
  seen,
}: Sheet<L, R>): SeenLine<L>[] => {
  const there = new Set(rows.value.map(({ id }) => id));
  return seen.value.filter(({ id }) => there.has(id));
};
