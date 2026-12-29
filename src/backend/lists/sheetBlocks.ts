// RF-VP-25, ADR-0059 §4: a tab with products side by side: from which column to which each block goes. An empty column
// separates two of them; without one, each starts as far before its code as the first does.
import type { SheetViewRow } from "@backend/app/sheetView";

export interface SheetBlock {
  code: number;
  from: number;
  to: number;
}

const startOf = (rows: SheetViewRow[], codes: number[], index: number): number => {
  const [code, before] = [codes[index] as number, codes[index - 1]];
  if (before === undefined) return 0;
  for (let at = code - 1; at > before; at -= 1) if (rows.every(({ cells }) => !cells[at])) return at + 1;
  return Math.max(before + 1, code - (codes[0] as number));
};

// rows: the ones with a product; width: how many columns the tab has.
export const sheetBlocks = (rows: SheetViewRow[], codes: number[], width: number): SheetBlock[] => {
  const starts = codes.map((_, index) => startOf(rows, codes, index));
  return codes.map((code, index) => ({
    code,
    from: starts[index] as number,
    to: (starts[index + 1] ?? width) - 1,
  }));
};
