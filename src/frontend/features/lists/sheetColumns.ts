// RNF-20, ADR-0059 §5: which columns of a sheet are drawn: all of them, as every real list has few; of a very wide one, the
// ones in sight and some more on each side, so that going sideways shows no gap.
import type { DrawnCell } from "./sheetCells";

export interface ColumnRange {
  from: number;
  // The first one that is not drawn.
  to: number;
}

const fewest = 30;
// Pixels.
const spare = 300;

export const columnsInSight = (
  widths: number[],
  { left, width }: { left: number; width: number },
): ColumnRange => {
  if (widths.length <= fewest) return { from: 0, to: widths.length };
  const range = { from: 0, to: 0 };
  let start = 0;
  for (const own of widths) {
    if (start < left + width + spare) range.to += 1;
    start += own;
    if (start <= left - spare) range.from += 1;
  }
  return range;
};

// pinned: the column of the names, that stays in sight (RF-VP-12). A text may come from before, over the empty cells.
export const cellsInSight = (
  cells: DrawnCell[],
  { from, to }: ColumnRange,
  pinned: number | null,
): DrawnCell[] => cells.filter(({ at, span }) => (at < to && at + span > from) || at === pinned);
