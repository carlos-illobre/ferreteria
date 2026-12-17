// ADR-0025 §3, RF-LP-17: the sample of a sheet for a public issue keeps its structure and texts, changes every number
// for another of the same format and keeps at most 50 rows a sheet.
import { describe, expect, it } from "vitest";
import { anonymizeSheet, SAMPLE_ROWS } from "./anonymizeSheet";
import type { SheetBook, SheetCell } from "@backend/app/readBook";

const list: SheetCell[][] = [
  ["Código", "Descripción", "Precio s/IVA", null],
  ["A-120", "Tarugo 8 mm con tope", 1234.5, "$ 1.234,50"],
  ["B-7", "Silicona 280 ml", 0, "21 %"],
];
const offers: SheetCell[][] = Array.from({ length: 80 }, (_, row) => [`Fila ${row}`, row * 10 + 5]);
const book: SheetBook = [
  { name: "Lista", rows: list },
  { name: "Ofertas", rows: offers },
];

const digitsOf = (cell: SheetCell): string[] => [...String(cell).replace(/\D/g, "")];
const [sampleList = [], sampleOffers = []] = anonymizeSheet(book).map(({ rows }) => rows);
const cellOf = (row: number, column: number): SheetCell => sampleList[row]?.[column] ?? null;

describe("anonymizing a sheet (ADR-0025 §3)", () => {
  it("RF-LP-02: the same sheets, headers, texts and empty cells; at most 50 rows a sheet", () => {
    expect(anonymizeSheet(book).map(({ name, rows }) => [name, rows.length])).toEqual([
      ["Lista", 3],
      ["Ofertas", SAMPLE_ROWS],
    ]);
    expect(sampleList[0]).toEqual(list[0]);
    expect(sampleList.map((row) => row.slice(0, 2))).toEqual(list.map((row) => row.slice(0, 2)));
    expect(sampleOffers.map(([text]) => text)).toEqual(offers.slice(0, 50).map(([text]) => text));
  });

  it.each([
    [1, 2, /^[1-9]\d{3}\.[1-9]$/],
    [1, 3, /^\$ [1-9]\.\d{3},\d{2}$/],
    [2, 2, /^[1-9]$/],
    [2, 3, /^[1-9]\d %$/],
  ])("RF-LP-17: every digit of row %i, column %i changes and it keeps its format", (row, column, format) => {
    const original = digitsOf(list[row]?.[column] ?? null);
    expect(String(cellOf(row, column))).toMatch(format);
    digitsOf(cellOf(row, column)).forEach((digit, index) => expect(digit).not.toBe(original[index]));
  });

  it("RF-LP-17: a number stays a number", () => {
    expect([typeof cellOf(1, 2), typeof cellOf(2, 2)]).toEqual(["number", "number"]);
  });

  it("ADR-0046: with a fixed draw, the change is the same each time", () => {
    expect(anonymizeSheet([{ name: "A", rows: [[90, "0,5"]] }], () => 0)).toEqual([
      { name: "A", rows: [[11, "1,0"]] },
    ]);
  });
});
