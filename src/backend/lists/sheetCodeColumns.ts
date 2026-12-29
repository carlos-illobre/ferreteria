// RF-VP-08 RF-VP-25, ADR-0059 §4: where a tab writes the products' codes. A cell is a code when its value is one, however
// it is shown (a number goes with its thousands). A quantity that happens to be a code («100») is no code column: it
// repeats one code, while the real one has many.
import type { SheetViewRow } from "@backend/app/sheetView";
import { securityLimits } from "@shared/security/securityLimits";
import { eachSheetCell } from "./eachSheetCell";

const valueOf = (text: string, isNumber: boolean): string => (isNumber ? text.replaceAll(".", "") : text);

export const codeOf = ({ cells, numbers }: SheetViewRow, at: number): string =>
  valueOf(cells[at] ?? "", numbers.includes(at));

// The columns with codes, from left to right: one per block of products side by side; at most sheetRowProducts, the ones
// with more codes (RNF-30).
export const sheetCodeColumns = (rows: SheetViewRow[], ids: ReadonlyMap<string, string>): number[] => {
  const found = new Map<number, Set<string>>();
  for (const row of ids.size ? rows : [])
    eachSheetCell(row, (text, at, isNumber) => {
      const code = valueOf(text, isNumber);
      if (ids.has(code)) found.set(at, (found.get(at) ?? new Set()).add(code));
    });
  const most = Math.max(0, ...[...found.values()].map(({ size }) => size));
  return [...found]
    .filter(([, codes]) => codes.size * 4 >= most)
    .sort(([, one], [, other]) => other.size - one.size)
    .slice(0, securityLimits.sheetRowProducts)
    .map(([at]) => at)
    .sort((one, other) => one - other);
};
