// A row of a sheet and its data (RF-VP-21, RF-VP-24 to RF-VP-26, ADR-0059 §5): what it says, and which product it is.
import { describe, expect, it } from "vitest";
import type { SheetRow, SheetTab } from "@shared/lists/sheetTypes";
import { createSheet, type Sheet } from "./createSheet";
import { productAt, sheetRowFacts } from "./sheetRowFacts";

const row: SheetRow = {
  n: 7,
  cells: ["S-1", "Silicona", "1.234,50", "", "P-1", "Pinza", "980,00"],
  numbers: [2, 6],
  products: [
    { id: "one", from: 0, to: 2 },
    { id: "two", from: 4, to: 6 },
  ],
};
const header: SheetRow = {
  n: 6,
  cells: ["Código", "Descripción", "Precio", "", "Código", "Descripción", "Precio"],
  numbers: [],
};
const tab: SheetTab = {
  name: "Lista",
  // The third column of the file is hidden.
  columns: [0, 1, 3, 4, 5, 6, 7].map((at) => ({ at, width: null })),
  rows: [header, row],
  hiddenRows: 0,
  hiddenColumns: 1,
  head: 0,
  nameColumn: null,
};
const opened = (): Sheet => createSheet({ supplier: "ACME", file: "x.xlsx", when: "25/11", tabs: [tab] });

describe("the data of a row", () => {
  it("RF-VP-25: the product of the block that was touched; the first one between two", () => {
    expect([0, 2, 3, 5].map((column) => productAt(row, column)?.id)).toEqual(["one", "one", "one", "two"]);
    expect(productAt(header, 0)).toBeUndefined();
  });

  it("RF-VP-21, RF-VP-25: the filled cells of its product, each with its header", () => {
    expect(sheetRowFacts(tab, row, row.products?.[1])).toEqual([
      { name: "Código", text: "P-1", isNumber: false },
      { name: "Descripción", text: "Pinza", isNumber: false },
      { name: "Precio", text: "980,00", isNumber: true },
    ]);
  });

  it("RF-VP-21: a header that repeats says its letter too, the file's one", () => {
    const names = sheetRowFacts(tab, row, undefined).map(({ name }) => name);
    expect(names).toEqual(["Código", "Descripción", "Precio", "Código (F)", "Descripción (G)", "Precio (H)"]);
  });

  it("RF-VP-24: without a header, or with an empty one, the column's letter", () => {
    const unread = { ...tab, head: null };
    expect(sheetRowFacts(unread, row, row.products?.[0]).map(({ name }) => name)).toEqual([
      "Columna A",
      "Columna B",
      "Columna D",
    ]);
    const short = { ...tab, rows: [{ ...header, cells: ["", "Descripción"] }, row] };
    expect(sheetRowFacts(short, row, row.products?.[0]).map(({ name }) => name)).toEqual([
      "Columna A",
      "Descripción",
      "Columna D",
    ]);
  });
});

describe("opening it with the keyboard", () => {
  it("RF-VP-26: Enter opens the row the arrows are at, and nothing before they are used", () => {
    const sheet = opened();
    expect(sheet.openCursor()).toBe(false);
    expect(sheet.opened.value).toBeNull();
    sheet.move("ArrowDown", 10);
    expect(sheet.openCursor()).toBe(true);
    expect(sheet.opened.value).toEqual({ at: 1, column: 0 });
  });
});
