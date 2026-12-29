// RF-VP-08 RF-VP-09 RF-VP-25, ADR-0059 §4: what Ferrebress adds to a tab, whoever the supplier is: the product of each
// row, by its code; the header, the widest row of only texts over the first product; and the column with the names, the
// one with the longest texts. Without products, nothing: the tab is seen just the same.
import type { SheetViewRow, SheetViewTab } from "@backend/app/sheetView";
import type { SheetTab } from "@shared/lists/sheetTypes";
import { securityLimits } from "@shared/security/securityLimits";
import { eachSheetCell } from "./eachSheetCell";
import { sheetBlocks, type SheetBlock } from "./sheetBlocks";
import { codeOf, sheetCodeColumns } from "./sheetCodeColumns";

const filled = ({ cells }: SheetViewRow): number => cells.filter(Boolean).length;

const headOf = (rows: SheetViewRow[], firstProduct: number): number | null => {
  let head: number | null = null;
  rows.slice(0, firstProduct).forEach((row, at) => {
    if (row.numbers.length || filled(row) < 2) return;
    if (head === null || filled(row) >= filled(rows[head] as SheetViewRow)) head = at;
  });
  return head !== null && head <= securityLimits.sheetRowsOverHead ? head : null;
};

// Two blocks have two names: none of them is the tab's.
const nameColumnOf = (rows: SheetViewRow[], blocks: SheetBlock[]): number | null => {
  const [block, another] = blocks;
  if (!block || another) return null;
  const letters = new Map<number, number>();
  for (const row of rows)
    eachSheetCell(row, (text, at, isNumber) => {
      if (at !== block.code && !isNumber) letters.set(at, (letters.get(at) ?? 0) + text.length);
    });
  const [longest] = [...letters].sort(([, one], [, other]) => other - one);
  return longest ? longest[0] : null;
};

export const knownSheet = (tab: SheetViewTab, ids: ReadonlyMap<string, string>): SheetTab => {
  const codes = sheetCodeColumns(tab.rows, ids);
  const isProduct = (row: SheetViewRow): boolean => codes.some((at) => ids.has(codeOf(row, at)));
  const products = tab.rows.filter(isProduct);
  if (!products.length) return { ...tab, head: null, nameColumn: null };
  const blocks = sheetBlocks(products, codes, tab.columns.length);
  const linked = (row: SheetViewRow) =>
    blocks.flatMap(({ code, from, to }) => {
      const id = ids.get(codeOf(row, code));
      return id === undefined ? [] : [{ id, from, to }];
    });
  return {
    ...tab,
    head: headOf(tab.rows, tab.rows.findIndex(isProduct)),
    nameColumn: nameColumnOf(products, blocks),
    rows: tab.rows.map((row) => (isProduct(row) ? { ...row, products: linked(row) } : row)),
  };
};
