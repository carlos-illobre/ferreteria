// RF-VP-14, ADR-0059 §2: what the supplier hid is not sent, however it was hidden; only how much it is.
import { CFB } from "xlsx";
import { describe, expect, it } from "vitest";
import { sheetView } from "./sheetView";
import { bookOf, bytesOf, sheetOf } from "./sheetViewFixtures";

// Each file is read in a process of its own (sheetApart): slower than the default 5 s under a loaded machine.
describe("what a sheet hides", { timeout: 20_000 }, () => {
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

  it("RF-VP-14: a row without height or a column without width is hidden too", async () => {
    const sheet = sheetOf([
      ["a", "b"],
      ["c", "d"],
      ["e", "f"],
    ]);
    sheet["!rows"] = [{}, { hpt: 0 }];
    const file = CFB.read(Buffer.from(bytesOf(bookOf({ Lista: sheet }))), { type: "buffer" });
    const path = "/xl/worksheets/sheet1.xml";
    const xml = Buffer.from((CFB.find(file, path) as { content: Uint8Array }).content).toString();
    const cols = '<cols><col min="2" max="2" width="0" customWidth="1"/></cols><sheetData>';
    CFB.utils.cfb_add(
      file,
      path,
      Buffer.from(
        xml.replace("<sheetData>", cols).replace('<row r="2"', '<row r="2" ht="0" customHeight="1"'),
      ),
    );
    const bytes = new Uint8Array(CFB.write(file, { fileType: "zip", type: "buffer" }) as Buffer);
    expect((await sheetView(bytes, "xlsx"))[0]).toMatchObject({
      rows: [
        { n: 1, cells: ["a"] },
        { n: 3, cells: ["e"] },
      ],
      hiddenRows: 1,
      hiddenColumns: 1,
    });
  });

  it("RF-VP-14: of two tabs with the same name, one hidden, neither is seen", async () => {
    const book = bookOf({ Lista: sheetOf([["a"]]), Costos: sheetOf([["secreto"]]) });
    book.Workbook = { Sheets: [{ Hidden: 0 }, { Hidden: 1 }] };
    const file = CFB.read(Buffer.from(bytesOf(book)), { type: "buffer" });
    const path = "/xl/workbook.xml";
    const xml = Buffer.from((CFB.find(file, path) as { content: Uint8Array }).content).toString();
    CFB.utils.cfb_add(file, path, Buffer.from(xml.replace('name="Costos"', 'name="Lista"')));
    const bytes = new Uint8Array(CFB.write(file, { fileType: "zip", type: "buffer" }) as Buffer);
    expect(await sheetView(bytes, "xlsx")).toEqual([]);
  });
});

// Suppliers' programs export lists as web pages with the name of a sheet (.xls, .csv).
describe("a list that is a web page", { timeout: 20_000 }, () => {
  const seen = (text: string) => sheetView(new TextEncoder().encode(text), "csv");
  const pageOf = (rows: string, head = ""): string =>
    `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head>${head}</head><body><table>${rows}</table></body></html>`;
  const row = "<tr><td>B-1</td><td>1.234,50</td></tr>";
  const shown = [{ rows: [{ n: 1, cells: ["B-1", "1.234,50"] }] }];

  it("RF-VP-29: one that hides nothing is seen, also with the empty row Excel leaves hidden at its end", async () => {
    const last = "<tr height=0 style='display:none'><td width=64></td>\n<td width=80></td></tr>";
    for (const page of [pageOf(row), `\n ${pageOf(row)}`, pageOf(row + last), `<table>${row}</table>`])
      expect(await seen(page)).toMatchObject(shown);
  });

  it("RF-VP-14 RF-VP-29: one that hides something is refused: SheetJS would not say what", async () => {
    const hidden = [
      "<tr style='display:none'><td>costo</td></tr>",
      '<tr style="visibility : hidden"><td>costo</td></tr>',
      "<tr hidden><td>costo</td></tr>",
      '<tr><td HIDDEN="">costo</td></tr>',
    ].map((other) => pageOf(row + other));
    const byClass = pageOf(row, "<style>.oculta { display: none }</style>");
    for (const page of [...hidden, byClass])
      await expect(seen(page)).rejects.toMatchObject({ status: 422, code: "sheet_unreadable" });
  });

  it("RF-VP-14 RF-VP-29: an Excel 2003 XML says what it hides: it is seen without it", async () => {
    const cell = (text: string): string => `<Cell><Data ss:Type="String">${text}</Data></Cell>`;
    const book = `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Lista"><Table><Row>${cell("B-1")}</Row><Row ss:Hidden="1">${cell("costo")}</Row></Table></Worksheet></Workbook>`;
    expect(await seen(book)).toMatchObject([{ rows: [{ n: 1, cells: ["B-1"] }], hiddenRows: 1 }]);
  });

  it("RF-LP-10: a .csv that only starts with «<» is a list like any other", async () => {
    expect(await seen("<3 mm;precio\n1;2")).toMatchObject([
      { rows: [{ cells: ["<3 mm", "precio"] }, { n: 2 }] },
    ]);
  });
});
