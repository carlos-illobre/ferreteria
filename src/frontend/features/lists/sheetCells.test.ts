// The cells of a sheet's row as they are drawn (ADR-0059 §2): which text goes over which cells, and to which side.
import { describe, expect, it } from "vitest";
import type { SheetRow, SheetTab } from "@shared/lists/sheetTypes";
import { drawnCells, headCells, isRight, isTableRow, lookOf } from "./sheetCells";

const rowOf = (cells: string[], more: Partial<SheetRow> = {}): SheetRow => ({
  n: 1,
  cells,
  numbers: [],
  ...more,
});
const tabOf = (rows: SheetRow[], more: Partial<SheetTab> = {}): SheetTab => ({
  name: "Lista",
  columns: Array.from({ length: 4 }, (_, at) => ({ at, width: null })),
  rows,
  hiddenRows: 0,
  hiddenColumns: 0,
  head: 0,
  nameColumn: null,
  ...more,
});
const products = [{ id: "p1", from: 0, to: 3 }];

describe("the cells of a row", () => {
  const spans = (row: SheetRow, isTable = false): number[] =>
    drawnCells(row, 4, isTable).map(({ span }) => span);

  it("RF-VP-13: a text goes over the empty cells after it, as in Excel", () => {
    expect(spans(rowOf(["Grupo 01"]))).toEqual([4]);
    expect(spans(rowOf(["Nota", "", "Lista 31"]))).toEqual([2, 2]);
  });

  it("RF-VP-07: a number, an empty cell and the cells of the table stay in their column", () => {
    expect(spans(rowOf(["", "10,00"], { numbers: [1] }))).toEqual([1, 1, 1, 1]);
    expect(spans(rowOf(["B-1", "Bisagra", ""], { products }), true)).toEqual([1, 1, 1, 1]);
  });

  it("RF-VP-09: the header's names are over their column, to the right over the numbers", () => {
    const head = rowOf(["Código", "", "Precio"]);
    const tab = tabOf([head, rowOf(["B-1", "", "10,00"], { products, numbers: [2] })]);
    expect(headCells(tab, head).map(({ text, isNumber }) => [text, isNumber])).toEqual([
      ["Código", false],
      ["", false],
      ["Precio", true],
      ["", false],
    ]);
    expect(headCells(tabOf([head]), head).some(({ isNumber }) => isNumber)).toBe(false);
  });

  it("RF-VP-07 RF-VP-24: a text among the prices («consultar») goes to the right with them; a group's title does not", () => {
    const priced = rowOf(["B-1", "Bisagra", "10,00"], { products, numbers: [2] });
    const asked = rowOf(["B-2", "Bisagra", "consultar"]);
    const tab = tabOf([rowOf(["Código", "Detalle", "Precio"]), priced, asked]);
    const right = (row: SheetRow, of = tab): number[] => [0, 1, 2, 3].filter((at) => isRight(of, row, at));
    expect(right(priced)).toEqual([2]);
    expect(right(asked)).toEqual([2]);
    expect(right(rowOf(["", "", "Grupo 01"]), tab)).toEqual([]);
    expect([...right(asked, { ...tab, head: null }), ...right(asked, tabOf([asked]))]).toEqual([]);
  });

  it("RF-VP-08 RF-VP-24: a product, a group, a row that is no product, and a sheet nobody read", () => {
    const tab = tabOf([]);
    expect(lookOf(tab, rowOf(["B-1", "Bisagra"], { products }))).toBe("product");
    expect(lookOf(tab, rowOf(["Grupo 01"]))).toBe("group");
    expect(lookOf(tab, rowOf(["B-9", "consultar"]))).toBe("unknown");
    expect(lookOf(tabOf([], { head: null }), rowOf(["Grupo 01"]))).toBe("plain");
    expect(isTableRow(tab, rowOf(["B-9", "consultar"]))).toBe(true);
    expect(isTableRow(tab, rowOf(["Grupo 01"]))).toBe(false);
  });
});
