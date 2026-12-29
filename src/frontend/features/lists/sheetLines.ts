// RF-VP-09: the rows of a tab under its header, by their place in its rows; all of them without a header.
import type { SheetTab } from "@shared/lists/sheetTypes";

export const sheetLines = ({ head, rows }: SheetTab): number[] => {
  const first = head === null ? 0 : head + 1;
  return Array.from({ length: rows.length - first }, (_, line) => line + first);
};
