// ADR-0059 §5: which lines of a sheet are drawn: the ones in sight and a few more on each side, so that scrolling shows no
// gap. Every line has the same height.
export interface SheetSight {
  // How far the lines' start is over the top of what is in sight; negative while something is shown before them.
  above: number;
  height: number;
  rowHeight: number;
  count: number;
}

const spare = 8;

export const linesInSight = ({
  above,
  height,
  rowHeight,
  count,
}: SheetSight): { from: number; to: number } => ({
  from: Math.min(Math.max(Math.floor(above / rowHeight) - spare, 0), count),
  to: Math.min(Math.max(Math.ceil((above + height) / rowHeight) + spare, 0), count),
});

// Where to scroll for a line to be in sight under the header; null when it already is.
export const scrollToLine = (
  line: number,
  { above, height, rowHeight }: SheetSight,
  headHeight: number,
): number | null => {
  const top = line * rowHeight;
  if (top < above + headHeight) return top - headHeight;
  return top + rowHeight > above + height ? top + rowHeight - height : null;
};

export interface ColumnPlace {
  from: number;
  to: number;
}

// Where a column starts and ends, from the first one; null for none.
export const columnPlace = (widths: number[], column: number | null): ColumnPlace | null => {
  if (column === null) return null;
  const from = widths.slice(0, column).reduce((sum, width) => sum + width, 0);
  return { from, to: from + (widths[column] ?? 0) };
};

// Where to scroll for a match (RF-VP-16): well inside what is in sight, with some rows over it; null when it already is.
export const scrollToMatch = (
  line: number,
  { above, height, rowHeight }: SheetSight,
  headHeight: number,
): number | null => {
  const top = line * rowHeight;
  const isInSight = top >= above + headHeight && top + rowHeight * 2 <= above + height;
  return isInSight ? null : Math.round(top - height / 2.6);
};

// The same to the side, for the column that matches.
export const scrollToColumn = (
  column: ColumnPlace | null,
  { left, width }: { left: number; width: number },
): number | null => {
  if (!column || (column.from >= left && column.to <= left + width)) return null;
  return Math.max(0, Math.round(column.from - width / 3));
};
