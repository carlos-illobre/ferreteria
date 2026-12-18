// ADR-0025 §3, RF-LP-02, RF-LP-17: the sample of a sheet for a public issue keeps the list's notes, the column
// headers and the product rows, changes every number for another of the same format, takes out contact data and
// any other text, and keeps at most 50 rows a sheet. Every name, phone, mail and CUIT here is invented.
import { describe, expect, it } from "vitest";
import { anonymizeSheet, MASK, SAMPLE_ROWS } from "./anonymizeSheet";
import type { SheetBook, SheetCell } from "@backend/app/readBook";

const M = MASK;
const supplier: SheetCell[][] = [
  ["Distribuidora Ejemplo", null, null],
  ["Lista de precios", "Vigencia 14-08-2026", "14/08/2026"],
  ["Precios netos, SIN IVA", "14-08-2026", 46248],
  ["Contacto: Juan Pérez", null, "ventas@ejemplo.com"],
  ["Juan Pérez", "11-5555-0000", 1155550000],
  ["CUIT 30-12345678-9", null, null],
  ["Código", "Descripción", "Precio"],
  ["TORNILLERÍA", null, null],
  ["A-120", "Tarugo 8 mm con tope", 1234.5, "Ver con Juan"],
  ["7790001112223", "Silicona 280 ml, pedidos al 11-5555-0000", "$ 1.234,50"],
  ["11-5555-0000", "Cinta métrica 5 m", 20],
  ["B-7", "Lija al agua, consultas a ventas@ejemplo.com", 90],
  [null, "  ", null],
  ["Atte. Juan Pérez", null, null],
  ["Juan Pérez", "11-5555-0000", null],
  ["Precios sujetos a cambio", null, null],
];

const prices: SheetCell[][] = [
  ["Código", "Precio s/IVA", "Precio"],
  ["A-1", 1234.5, "$ 1.234,50"],
  ["A-2", 0, "21 %"],
];

const sampleOf = (rows: SheetCell[][]): SheetCell[][] =>
  anonymizeSheet([{ name: "Lista", rows }], () => 0)[0]?.rows ?? [];

describe("the sample of a sheet without parser (ADR-0025 §3)", () => {
  it("RF-LP-02: a supplier's list keeps its notes, headers and products, never the contact data", () => {
    expect(sampleOf(supplier)).toEqual([
      [M, null, null],
      ["Lista de precios", "Vigencia 14-08-2026", "14/08/2026"],
      ["Precios netos, SIN IVA", "20-10-0100", 11111],
      [M, null, M],
      [M, M, M],
      [M, null, null],
      ["Código", "Descripción", "Precio"],
      [M, null, null],
      ["A-120", "Tarugo 8 mm con tope", 2111.1, M],
      ["1001110000000", `Silicona 280 ml, pedidos al ${M}`, "$ 2.000,01"],
      ["20-0000-1111", "Cinta métrica 5 m", 11],
      [M, M, M],
      [null, "  ", null],
      [M, null, null],
      [M, M, null],
      [M, null, null],
    ]);
  });

  it("RF-LP-02: a CUIT or a DNI inside a product's text is taken out; a date stays", () => {
    const rows = [
      ["Código", "Descripción", "Precio"],
      ["C-1", "Kit de prueba 20.123.456 y (011) 4555-0000, lote 01/02/2026", 5],
    ];
    expect(sampleOf(rows)[1]).toEqual(["C-1", `Kit de prueba ${M} y ${M}, lote 01/02/2026`, 1]);
  });

  it("RF-LP-02: a sheet with no row of headers keeps its product rows, and only them", () => {
    const rows = [["Ver con Juan"], ["Fila 1", 15], ["Juan Pérez", "11-5555-0000"]];
    expect(sampleOf(rows)).toEqual([[M], ["Fila 1", 21], [M, M]]);
  });

  it("RF-LP-02: a row that names a contact is never the headers", () => {
    const rows = [
      ["Contacto", "Teléfono", "Correo", "Web"],
      ["www.ejemplo.com", "Código", "Precio", null],
      ["A-1", "Tarugo", 15, null],
    ];
    expect(sampleOf(rows)).toEqual([
      [M, M, M, M],
      [M, M, M, null],
      ["A-1", "Tarugo", 21, null],
    ]);
  });

  it.each([
    [1, 1, /^[1-9]\d{3}\.[1-9]$/],
    [1, 2, /^\$ [1-9]\.\d{3},\d{2}$/],
    [2, 1, /^[1-9]$/],
    [2, 2, /^[1-9]\d %$/],
  ])("RF-LP-17: every digit of row %i, column %i changes and it keeps its format", (row, column, format) => {
    const cellOf = (rows: SheetCell[][]): string => String(rows[row]?.[column]);
    const digitsOf = (rows: SheetCell[][]): string[] => [...cellOf(rows).replace(/\D/g, "")];
    const sample = anonymizeSheet([{ name: "Lista", rows: prices }])[0]?.rows ?? [];
    expect(cellOf(sample)).toMatch(format);
    digitsOf(sample).forEach((digit, at) => expect(digit).not.toBe(digitsOf(prices)[at]));
  });

  it("RF-LP-17: a number stays a number", () => {
    const sample = anonymizeSheet([{ name: "Lista", rows: prices }])[0]?.rows ?? [];
    expect([typeof sample[1]?.[1], typeof sample[2]?.[1]]).toEqual(["number", "number"]);
  });

  it("ADR-0025 §3: the same sheets, at most 50 rows each", () => {
    const book: SheetBook = [
      { name: "Lista", rows: supplier },
      { name: "Ofertas", rows: Array.from({ length: 80 }, (_, row) => [`Fila ${row}`, row * 10 + 5]) },
    ];
    expect(anonymizeSheet(book).map(({ name, rows }) => [name, rows.length])).toEqual([
      ["Lista", supplier.length],
      ["Ofertas", SAMPLE_ROWS],
    ]);
  });
});
