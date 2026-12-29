// RF-VP-13, ADR-0059 §2: the cells of a row as they are drawn: a text goes over the empty cells after it, as in Excel (so a
// merged cell shows whole); a number, the header and the rows of its table stay in their column.
import type { SheetRow, SheetTab } from "@shared/lists/sheetTypes";

export interface DrawnCell {
  at: number;
  span: number;
  text: string;
  isNumber: boolean;
}

const spanFrom = ({ cells }: SheetRow, at: number, count: number): number => {
  let end = at + 1;
  while (end < count && !cells[end]) end += 1;
  return end - at;
};

const cellAt = (row: SheetRow, at: number, end: number): DrawnCell => {
  const text = row.cells[at] ?? "";
  const isNumber = row.numbers.includes(at);
  return { at, span: text === "" || isNumber ? 1 : spanFrom(row, at, end), text, isNumber };
};

// isTable: a row of the table under a known header: every cell in its column.
export const drawnCells = (row: SheetRow, count: number, isTable: boolean): DrawnCell[] => {
  const drawn: DrawnCell[] = [];
  let at = 0;
  while (at < count) {
    const cell = cellAt(row, at, isTable ? at + 1 : count);
    drawn.push(cell);
    at += cell.span;
  }
  return drawn;
};

const known = new WeakMap<SheetTab, number[]>();

// The columns of the prices and the other numbers: the ones of the first product.
const numberColumns = (tab: SheetTab): number[] => {
  const columns = known.get(tab) ?? tab.rows.find(({ products }) => products)?.numbers ?? [];
  known.set(tab, columns);
  return columns;
};

// The header's names stay in their columns, and to the right over the numbers.
export const headCells = (tab: SheetTab, { cells }: SheetRow): DrawnCell[] => {
  const numbers = numberColumns(tab);
  return tab.columns.map((_, at) => ({
    at,
    span: 1,
    text: cells[at] ?? "",
    isNumber: numbers.includes(at),
  }));
};

// product: opens ours; group: its title («Grupo 01»); unknown: a row that is no product (RF-VP-24); plain: nobody read the
// sheet, so nothing is said of it.
export type SheetRowLook = "product" | "group" | "unknown" | "plain";

export const lookOf = ({ head }: SheetTab, { cells, products }: SheetRow): SheetRowLook => {
  if (head === null) return "plain";
  if (products) return "product";
  return cells.filter(Boolean).length === 1 ? "group" : "unknown";
};

export const isTableRow = (tab: SheetTab, row: SheetRow): boolean =>
  ["product", "unknown"].includes(lookOf(tab, row));

// A number, and a text among the numbers of the table («consultar»), go to the right.
export const isRight = (tab: SheetTab, row: SheetRow, at: number): boolean =>
  row.numbers.includes(at) || (isTableRow(tab, row) && numberColumns(tab).includes(at));
