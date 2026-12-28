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
