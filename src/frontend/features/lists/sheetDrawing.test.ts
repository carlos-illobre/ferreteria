// How a sheet is drawn, without a page (ADR-0059 §5): which lines, how wide each column and its texts.
import { describe, expect, it } from "vitest";
import type { SheetRow, SheetTab } from "@shared/lists/sheetTypes";
import { sheetSizes } from "./sheetSizes";
import { columnLetters, sheetHidden, sheetOrigin, sheetTitle } from "./sheetTexts";
import { linesInSight, scrollToLine } from "./sheetWindow";
import { sheetWidths } from "./sheetWidths";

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

describe("linesInSight", () => {
  const sight = { height: 360, rowHeight: 36, count: 1000 };

  it("ADR-0059 §5: the ones in sight and eight more on each side", () => {
    expect(linesInSight({ ...sight, above: 3600 })).toEqual({ from: 92, to: 118 });
  });

  it("ADR-0059 §5: never before the first nor after the last", () => {
    expect(linesInSight({ ...sight, above: -200 })).toEqual({ from: 0, to: 13 });
    expect(linesInSight({ ...sight, above: 35_700 })).toEqual({ from: 983, to: 1000 });
    expect(linesInSight({ ...sight, above: 3600, count: 3 })).toEqual({ from: 3, to: 3 });
  });

  it("RF-VP-26: a line out of sight is brought under the header or to the bottom; one in sight, left there", () => {
    const now = { ...sight, above: 3600 };
    expect(scrollToLine(50, now, 40)).toBe(1760);
    expect(scrollToLine(100, now, 40)).toBe(3560);
    expect(scrollToLine(105, now, 40)).toBeNull();
    expect(scrollToLine(120, now, 40)).toBe(3996);
  });
});

describe("sheetWidths", () => {
  it("ADR-0059 §1: as in the file, but never so narrow that a number is cut nor wider than the most", () => {
    const columns = [50, 900, 20, 20].map((width, at) => ({ at, width }));
    const rows = [rowOf(["a", "b", "c", "d"]), rowOf(["x", "y", "1.234.567,89", ""], { numbers: [2] })];
    expect(sheetWidths(tabOf(rows, { columns }))).toEqual([56, 430, 117, 56]);
  });

  it("ADR-0059 §1: without a width in the file, what its texts ask for; a title over the table asks for nothing", () => {
    const rows = [
      rowOf(["Un membrete muy largo que ocupa toda la fila"]),
      rowOf(["Código", "Detalle", "", ""]),
      rowOf(["A-1", "Bisagra munición"]),
      rowOf(["Grupo de herrajes y cerraduras"]),
    ];
    expect(sheetWidths(tabOf(rows, { head: 1 }))).toEqual([72, 180, 56, 56]);
    // Nobody read it: a text with an empty cell after it goes over it, as in Excel, and asks for nothing either.
    const unread = [
      rowOf(["Bulonera de ejemplo", "", "Vigencia"]),
      rowOf(["Medida", "Precio de lista", "x"]),
    ];
    expect(sheetWidths(tabOf(unread, { head: null }))).toEqual([84, 170, 56, 56]);
  });
});

describe("sheetSizes", () => {
  const rows = [
    rowOf(["Membrete"]),
    rowOf(["Marca", "Descripción", "Precio", ""]),
    rowOf(["ACME", "Bisagra", "10,00", "x".repeat(60)], { numbers: [2], products }),
  ];
  const tab = tabOf(rows, { head: 1, nameColumn: 1 });

  it("RF-VP-09: on the computer it opens at its first row and column", () => {
    expect(sheetSizes(tab, false)).toMatchObject({ rowHeight: 36, opensAt: { left: 0, top: 0 } });
    // RF-CF-28: wider and taller with large text, and only on the computer.
    const large = sheetSizes(tab, false, true);
    expect(large.rowHeight).toBe(44);
    expect(large.widths.every((width, at) => width > (sheetSizes(tab, false).widths[at] ?? 0))).toBe(true);
    expect(sheetSizes(tab, true, true)).toEqual(sheetSizes(tab, true));
  });

  it("RF-VP-12: on the phone it opens at its header, with the names at the left edge", () => {
    expect(sheetSizes(tab, true)).toEqual({
      widths: [56, 186, 63, 230],
      rowHeight: 56,
      headHeight: 40,
      opensAt: { left: 56, top: 27 },
    });
  });

  it("RF-VP-12: one without a header nor names, at its start", () => {
    const unread = tabOf(rows, { head: null, nameColumn: null });
    expect(sheetSizes(unread, true).opensAt).toEqual({ left: 0, top: 0 });
  });
});

describe("what a sheet says of itself", () => {
  const data = { supplier: "IXNOVA", file: "lista 48.xlsx", tabs: [] };

  it("CU-27: its file and when it was imported; without a parser, when it was uploaded", () => {
    expect(sheetOrigin({ ...data, when: "25/11" })).toBe("lista 48.xlsx · importada el 25/11");
    expect(sheetOrigin({ ...data, when: "Hoy, 09:12" })).toBe("lista 48.xlsx · importada hoy, 09:12");
    expect(sheetOrigin({ ...data, supplier: null, when: "07/12" })).toBe(
      "Subida el 07/12 · todavía sin lector",
    );
  });

  it("RF-VP-11: whose it is; the phone's title is shorter; one nobody read, by its file", () => {
    expect(sheetTitle(data, false)).toBe("Planilla de IXNOVA");
    expect(sheetTitle(data, true)).toBe("IXNOVA");
    expect(sheetTitle({ ...data, supplier: null }, false)).toBe("lista 48.xlsx");
  });

  it.each([
    [0, 0, null],
    [1, 0, "1 columna oculta en el archivo"],
    [0, 3, "3 filas ocultas en el archivo"],
    [2, 1, "2 columnas y 1 fila ocultas en el archivo"],
  ])("RF-VP-14: %i columns and %i rows hidden", (hiddenColumns, hiddenRows, text) => {
    expect(sheetHidden(tabOf([], { hiddenColumns, hiddenRows }))).toBe(text);
  });

  it("RF-VP-09: the letters of the columns, as Excel's", () => {
    expect([0, 25, 26, 51, 52, 199].map(columnLetters)).toEqual(["A", "Z", "AA", "AZ", "BA", "GR"]);
  });
});
