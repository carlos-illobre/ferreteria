// RF-VP-07 RF-VP-13 RF-VP-14, ADR-0059 §1 and §2: invented files of every shape a supplier may send, seen as they are:
// nothing here knows a format. The formats, what is hidden and what the library guesses wrong.
import { utils } from "xlsx";
import { describe, expect, it } from "vitest";
import { sheetView } from "./sheetView";
import { bookOf, bytesOf, seenCsv, seenTab, sheetOf, textsOf } from "./sheetViewFixtures";

// Each file is read in a process of its own (sheetApart): slower than the default 5 s under a loaded machine.
describe("sheetView", { timeout: 20_000 }, () => {
  it.each(["xlsx", "biff8"] as const)("RF-VP-07: the header on row 1 (%s)", async (bookType) => {
    const rows = [
      ["Código", "Detalle", "Precio"],
      ["A-1", "Pinza universal", 1500.5],
    ];
    expect(await seenTab(sheetOf(rows), bookType)).toMatchObject({
      name: "Lista",
      columns: [{ at: 0 }, { at: 1 }, { at: 2 }],
      rows: [
        { n: 1, cells: ["Código", "Detalle", "Precio"], numbers: [] },
        { n: 2, cells: ["A-1", "Pinza universal", "1500,5"], numbers: [2] },
      ],
      hiddenRows: 0,
      hiddenColumns: 0,
    });
  });

  it("RF-VP-07: a letterhead, empty rows, sections in the middle and two blocks side by side, where they are", async () => {
    const rows = [
      [null],
      ["PROVEEDOR EJEMPLO"],
      [null],
      ["Cód.", "Bisagras", "Precio", null, "Cód.", "Manijas", "Precio"],
      ["Grupo 01"],
      ["B-1", "Bisagra", 10, null, "M-1", "Manija", 20],
      [null, null, null],
    ];
    const tab = await seenTab(sheetOf(rows));
    expect(tab.rows.map(({ n }) => n)).toEqual([2, 3, 4, 5, 6]);
    expect(textsOf(tab)).toEqual([
      ["PROVEEDOR EJEMPLO"],
      [],
      ["Cód.", "Bisagras", "Precio", "", "Cód.", "Manijas", "Precio"],
      ["Grupo 01"],
      ["B-1", "Bisagra", "10", "", "M-1", "Manija", "20"],
    ]);
  });

  it("RF-VP-07: a table that starts at C3 keeps its columns and its row numbers", async () => {
    const tab = await seenTab(utils.sheet_add_aoa(sheetOf([]), [["Código"], ["A-1"]], { origin: "C3" }));
    expect(tab.rows).toMatchObject([
      { n: 3, cells: ["", "", "Código"] },
      { n: 4, cells: ["", "", "A-1"] },
    ]);
  });

  it("RF-VP-07: several tabs with different columns, one of them empty", async () => {
    const book = bookOf({ Lista: sheetOf([["a", "b"]]), Vacía: sheetOf([]), Ofertas: sheetOf([["c"]]) });
    const tabs = await sheetView(bytesOf(book), "xlsx");
    expect(tabs.map((tab) => [tab.name, textsOf(tab)])).toEqual([
      ["Lista", [["a", "b"]]],
      ["Vacía", []],
      ["Ofertas", [["c"]]],
    ]);
  });

  it("RF-VP-14: money, percentages and dates with the file's format, as written here", async () => {
    const sheet = sheetOf([[1234.5, 0.105, 46266, true]]);
    Object.assign(sheet["A1"] as object, { z: '"$" #,##0.00' });
    Object.assign(sheet["B1"] as object, { z: "0.0%" });
    Object.assign(sheet["C1"] as object, { z: "m/d/yy" });
    expect((await seenTab(sheet)).rows).toEqual([
      { n: 1, cells: ["$ 1.234,50", "10,5%", "01/09/2026", "VERDADERO"], numbers: [0, 1] },
    ]);
  });

  it("RF-VP-14: a barcode kept as a number shows all its digits", async () => {
    expect(textsOf(await seenTab(sheetOf([[7798234563857]])))).toEqual([["7798234563857"]]);
  });

  it("RF-VP-14: a formula shows its last saved value; without one, an empty cell", async () => {
    const sheet = sheetOf([["Total", 5, 6]]);
    sheet["B1"] = { t: "n", v: 12, f: "5+7" };
    sheet["C1"] = { t: "n", f: "1+1" };
    expect(textsOf(await seenTab(sheet))).toEqual([["Total", "12"]]);
  });

  it("RF-VP-13: a merged cell keeps its text in the first one", async () => {
    const sheet = sheetOf([
      ["Lista de precios", null, null],
      ["a", "b", "c"],
    ]);
    sheet["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 2 } }];
    expect(textsOf(await seenTab(sheet))).toEqual([["Lista de precios"], ["a", "b", "c"]]);
  });

  it("RF-VP-14: what the supplier hid is not sent, only counted; the rest keeps its place", async () => {
    const sheet = sheetOf([
      ["a", "costo", "c"],
      ["a2", "secreto", "c2"],
      ["a3", "x", "c3"],
    ]);
    sheet["!rows"] = [{}, { hidden: true }];
    sheet["!cols"] = [{ wpx: 60 }, { hidden: true }, {}];
    const book = bookOf({ Lista: sheet, Interna: sheetOf([["interna"]]) });
    book.Workbook = { Sheets: [{ Hidden: 0 }, { Hidden: 1 }] };
    const tabs = await sheetView(bytesOf(book), "xlsx");
    expect(tabs).toHaveLength(1);
    expect(tabs[0]).toMatchObject({
      columns: [{ at: 0, width: 60 }, { at: 2 }],
      rows: [
        { n: 1, cells: ["a", "c"] },
        { n: 3, cells: ["a3", "c3"] },
      ],
      hiddenRows: 1,
      hiddenColumns: 1,
    });
  });

  it("RF-VP-14: a CSV is taken as written: prices with a comma, codes with zeros, days and fractions", async () => {
    const tab = await seenCsv('Código;Detalle;Precio;Desde\n0012;"Tuerca; 1/2";1.234,50;1/9/2026');
    expect(textsOf(tab)).toEqual([
      ["Código", "Detalle", "Precio", "Desde"],
      ["0012", "Tuerca; 1/2", "1.234,50", "1/9/2026"],
    ]);
    expect(tab.rows[1]?.numbers).toEqual([2]);
  });

  it("RF-LP-10: a CSV saved on Windows keeps its accents", async () => {
    expect(textsOf(await seenCsv(Buffer.from("Descripción,Año", "latin1")))).toEqual([
      ["Descripción", "Año"],
    ]);
  });
});
