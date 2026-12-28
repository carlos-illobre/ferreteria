// RF-VP-08 RF-VP-25, ADR-0059 §4: where a tab writes the products' codes. A cell is a code when its value is one, however
// it is shown (a number goes with its thousands). A quantity that happens to be a code («100») is no code column: it
// repeats one code, while the real one has many.
import type { SheetViewRow } from "@backend/app/sheetView";

export const codeOf = ({ cells, numbers }: SheetViewRow, at: number): string => {
  const text = cells[at] ?? "";
  return numbers.includes(at) ? text.replaceAll(".", "") : text;
};

// The columns with codes, from left to right: one per block of products side by side.
export const sheetCodeColumns = (rows: SheetViewRow[], ids: ReadonlyMap<string, string>): number[] => {
  const found = new Map<number, Set<string>>();
  for (const row of rows)
    row.cells.forEach((_, at) => {
      const code = codeOf(row, at);
      if (ids.has(code)) found.set(at, (found.get(at) ?? new Set()).add(code));
    });
  const most = Math.max(0, ...[...found.values()].map(({ size }) => size));
  return [...found]
    .filter(([, codes]) => codes.size * 4 >= most)
    .map(([at]) => at)
    .sort((one, other) => one - other);
};
