// ADR-0025 §2, RF-LP-10: a pending file read into plain cells: .xlsx, and .csv in UTF-8 or Windows-1252.
import { describe, expect, it } from "vitest";
import { utils, write } from "xlsx";
import { sheetCells } from "./sheetCells";

const rows = [
  ["Código", "Descripción", "Precio"],
  ["A-1", "Tarugo ñandú", 12.5],
  [null, "Sin código", 3],
];

describe("reading a pending file (ADR-0025 §2)", () => {
  it("RF-LP-10: an .xlsx keeps its sheets, texts and numbers; an empty cell is null", () => {
    const book = utils.book_new();
    utils.book_append_sheet(book, utils.aoa_to_sheet(rows), "Lista");
    const bytes = new Uint8Array(write(book, { type: "array", bookType: "xlsx" }) as ArrayBuffer);
    expect(sheetCells(bytes, "xlsx")).toEqual([{ name: "Lista", rows }]);
  });

  it("RF-LP-10: a .csv is read as UTF-8 or, when it is not, as Windows-1252", () => {
    const text = "Código,Descripción\nA-1,Tarugo ñandú\n";
    const latin = Uint8Array.from([...text].map((char) => char.charCodeAt(0)));
    const expected = [
      ["Código", "Descripción"],
      ["A-1", "Tarugo ñandú"],
    ];
    expect(sheetCells(new TextEncoder().encode(text), "csv")[0]?.rows).toEqual(expected);
    expect(sheetCells(latin, "csv")[0]?.rows).toEqual(expected);
  });
});
