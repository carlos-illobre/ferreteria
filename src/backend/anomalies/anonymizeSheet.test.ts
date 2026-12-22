// ADR-0025 §3, RF-LP-02, RF-LP-17: the sample of a sheet for a public issue keeps the list's notes, the column
// headers and the product rows, changes every number for another of the same format, replaces contact data and
// any other text with invented values of the same form, and keeps at most 50 rows a sheet. Every name, phone, mail
// and CUIT here is invented.
import { describe, expect, it } from "vitest";
import { securityLimits } from "@shared/security/securityLimits";
import { anonymizeSheet } from "./anonymizeSheet";
import type { SheetBook, SheetCell } from "@backend/app/readBook";

const supplier: SheetCell[][] = [
  ["Distribuidora Ejemplo S.A.", null, null],
  ["Lista de precios", "Vigencia 14-08-2026", "14/08/2026"],
  ["Precios netos, SIN IVA", null, 46248],
  ["Contacto: Juan Pérez", "Tel.: (011) 5555-0000", "ventas@ejemplo.com"],
  ["JUAN PÉREZ", "+54 11 5555-0000", 1155550000],
  ["CUIT 30-12345678-9", "Av. Corrientes 1234, CABA", "www.ejemplo.com.ar"],
  ["Código", "Descripción", "Precio"],
  ["TORNILLERÍA", null, null],
  ["A-120", "Tarugo 8 mm con tope", 1234.5, "Ver con Juan"],
  ["7790001112223", "Silicona 280 ml, pedidos al 11-5555-0000", "$ 1.234,50"],
  ["B-7", "Cable para teléfono, consultas a ventas@ejemplo.com", 90],
  ["30-12345678-9", "Kit DNI 20.123.456", 15],
  ["Teléfono inalámbrico", "Juan Pérez", 1500],
  [null, "  ", null],
  ["Atte. Juan Pérez / 742", "Domicilio: Calle Falsa", null],
  ["Juan Pérez", "11-5555-0000", null],
  ["Precios sujetos a cambio sin previo aviso", null, null],
  ["consultar stock", null, null],
];

const sampleOf = (rows: SheetCell[][], random = (): number => 0): SheetCell[][] =>
  anonymizeSheet([{ name: "Lista", rows }], random)[0]?.rows ?? [];

// A fixed sequence of draws, so many different values come out the same each time.
const draws = (seed: number): (() => number) => {
  let state = seed;
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 2_147_483_648;
  };
};

const isValidCuit = (cuit: string): boolean => {
  const digits = [...cuit.replace(/\D/g, "")].map(Number);
  const sum = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2].reduce(
    (total, weight, at) => total + weight * (digits[at] ?? 0),
    0,
  );
  return (11 - (sum % 11)) % 11 === digits[10];
};

// The rows the determinism case compares: the first of «Ofertas», a phone of «Lista» and its contact row's texts.
const rowsOf = (sample: SheetBook): { offers: SheetCell[]; phone: SheetCell; contact: SheetCell[] } => {
  const [list, offers] = sample.map(({ rows }) => rows) as [SheetCell[][], SheetCell[][]];
  const contact = list[3] as SheetCell[];
  return { offers: offers[0] as SheetCell[], phone: (list[15] as SheetCell[])[1] as SheetCell, contact };
};

describe("the sample of a sheet without parser (ADR-0025 §3)", () => {
  it("RF-LP-02: a supplier's list keeps its notes, headers and products, with every contact invented", () => {
    expect(sampleOf(supplier)).toEqual([
      ["Proveedor 1", null, null],
      ["Lista de precios", "Vigencia 14-08-2026", "14/08/2026"],
      ["Precios netos, SIN IVA", null, 11111],
      ["Contacto: Persona 1", "Tel.: (100) 0000-1111", "contacto1@ejemplo.com"],
      ["PERSONA 1", "+10 00 0000-1111", 2211111111],
      ["CUIT 30-20000000-1", "Calle 1 2000, TEXTO 1", "www.ejemplo.com"],
      ["Código", "Descripción", "Precio"],
      ["RUBRO 1", null, null],
      ["A-120", "Tarugo 8 mm con tope", 2111.1, "Texto 2"],
      ["1001110000000", "Silicona 280 ml, pedidos al 20-0000-1111", "$ 2.000,01"],
      ["B-7", "Cable para teléfono, consultas a contacto1@ejemplo.com", 11],
      ["30-20000000-1", "Kit DNI 11.000.000", 21],
      ["Teléfono texto 3", "Persona 1", 2111],
      [null, "  ", null],
      ["Atte. Persona 1 / 100", "Domicilio: Calle 2", null],
      ["Persona 1", "20-0000-1111", null],
      ["Nota 1", null, null],
      ["rubro 2", null, null],
    ]);
  });

  it("RF-LP-02: a CUIT or CUIL keeps its type and form, changes every digit and has a valid check digit", () => {
    const random = draws(7);
    const cuits = Array.from({ length: 200 }, () =>
      String(sampleOf([["CUIT", "20-12345678-6"]], random)[0]?.[1]),
    );
    cuits.forEach((cuit) => {
      expect(cuit).toMatch(/^20-\d{8}-\d$/);
      expect(isValidCuit(cuit)).toBe(true);
      [...cuit.slice(3, 10)].forEach((digit, at) => expect(digit).not.toBe("1234567"[at]));
    });
    expect(new Set(cuits).size).toBeGreaterThan(100);
  });

  it("RF-LP-02: a phone keeps its prefix, brackets, separators and length, with every digit changed", () => {
    const phones = ["+54 9 11 5555-0000", "(011) 4555-0000", "11 5555 0000", "4555.0000"];
    const sample = sampleOf([["Tel."], ...phones.map((phone) => ["Juan Pérez", phone])], draws(3));
    phones.forEach((phone, at) => {
      const invented = String(sample[at + 1]?.[1]);
      expect(invented.replace(/\d/g, "0")).toBe(phone.replace(/\d/g, "0"));
      const changed = [...invented].filter((char, place) => /\d/.test(char) && char !== phone[place]);
      expect(changed.length).toBe(phone.replace(/\D/g, "").length);
    });
  });

  it("RF-LP-02: the same original is the same invented value in every row and sheet; names do not depend on chance", () => {
    const book: SheetBook = [
      { name: "Lista", rows: supplier },
      { name: "Ofertas", rows: [["Juan Pérez", "ventas@ejemplo.com", "11-5555-0000"]] },
    ];
    const [first, second] = [rowsOf(anonymizeSheet(book, draws(1))), rowsOf(anonymizeSheet(book, draws(2)))];
    expect(first.offers.slice(0, 2)).toEqual(["Persona 1", "contacto1@ejemplo.com"]);
    expect(first.offers[2]).toBe(first.phone);
    expect([first.contact[0], first.contact[2]]).toEqual([second.contact[0], second.contact[2]]);
  });

  it("RF-LP-02: a sheet with no row of headers keeps its product rows; the rest is invented", () => {
    const rows = [["Ver con Juan"], ["Fila 1", 15], ["Juan Pérez", "11-5555-0000"]];
    expect(sampleOf(rows)).toEqual([["Rubro 1"], ["Fila 1", 21], ["Persona 1", "20-0000-1111"]]);
  });

  it("RF-LP-02: a row that names a contact is never the headers", () => {
    const rows = [
      ["Contacto", "Teléfono", "Correo"],
      ["www.ejemplo.com", "Código", "Precio"],
      ["A-1", "Tarugo", 15],
    ];
    expect(sampleOf(rows)).toEqual([
      ["Contacto", "Teléfono", "Correo"],
      ["www.ejemplo.com", "Texto 1", "Texto 2"],
      ["A-1", "Tarugo", 21],
    ]);
  });

  it.each([
    [1, 1, /^[1-9]\d{3}\.[1-9]$/],
    [1, 2, /^\$ [1-9]\.\d{3},\d{2}$/],
    [2, 1, /^[1-9]$/],
    [2, 2, /^[1-9]\d %$/],
  ])("RF-LP-17: every digit of row %i, column %i changes and it keeps its format", (row, column, format) => {
    const prices = [
      ["Código", "Precio s/IVA", "Precio"],
      ["A-1", 1234.5, "$ 1.234,50"],
      ["A-2", 0, "21 %"],
    ];
    const cellOf = (rows: SheetCell[][]): string => String(rows[row]?.[column]);
    const digitsOf = (rows: SheetCell[][]): string[] => [...cellOf(rows).replace(/\D/g, "")];
    const sample = anonymizeSheet([{ name: "Lista", rows: prices }])[0]?.rows ?? [];
    expect(cellOf(sample)).toMatch(format);
    digitsOf(sample).forEach((digit, at) => expect(digit).not.toBe(digitsOf(prices)[at]));
    expect(typeof sample[row]?.[1]).toBe("number");
  });

  it("ADR-0025 §3, RF-LP-17: the same sheets, at most publicSampleRows each", () => {
    const more = securityLimits.publicSampleRows + 30;
    const book: SheetBook = [
      { name: "Lista", rows: supplier },
      { name: "Ofertas", rows: Array.from({ length: more }, (_, row) => [`Fila ${row}`, row * 10 + 5]) },
    ];
    expect(anonymizeSheet(book).map(({ name, rows }) => [name, rows.length])).toEqual([
      ["Lista", supplier.length],
      ["Ofertas", securityLimits.publicSampleRows],
    ]);
  });
});
