// CU-05 RF-LP-03 RF-LP-11 RF-LP-13 ADR-0025: the 3GE parser against its sample and the control table of
// docs/analisis/muestras/README.md, plus the rows the sample does not have.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { read, utils } from "xlsx";
import type { SheetBook } from "../parserContract";
import { parser3ge } from "./parser3ge";

const fileName = "Lista 3GE 26-08-26.xlsx";

// Test-only SheetJS → SheetBook: the real converter belongs to the import (V4).
const readBook = (path: URL): SheetBook => {
  const { Sheets } = read(readFileSync(path));
  return Object.entries(Sheets).map(([name, sheet]) => ({
    name,
    rows: utils.sheet_to_json<(string | number | null)[]>(sheet, { header: 1, defval: null }),
  }));
};

const sample = readBook(new URL(`../../../../docs/analisis/muestras/${fileName}`, import.meta.url));
const header = ["Código", "Descripción", "Precio Unitario", "Bulto", "Precio Bulto"];
const book = (rows: (string | number | null)[][]): SheetBook => [{ name: "Lista", rows: [header, ...rows] }];

describe("3GE parser recognize (RF-LP-03)", () => {
  it("CU-05 recognizes its sample by the header of sheet Lista", () => {
    expect(parser3ge.recognize(sample, fileName)).toBe(true);
  });

  it("RF-LP-02 rejects a file without sheet Lista, an empty one or another header", () => {
    expect(parser3ge.recognize([{ name: "Principal", rows: [header] }], fileName)).toBe(false);
    expect(parser3ge.recognize([{ name: "Lista", rows: [] }], fileName)).toBe(false);
    expect(parser3ge.recognize([{ name: "Lista", rows: [["Marca", "Cod Articulo"]] }], fileName)).toBe(false);
  });
});

describe("3GE parser parse: control table (CU-05)", () => {
  const list = parser3ge.parse(sample, fileName);

  it("CU-05 reads the 2.167 products of the sample and declares the supplier (RF-LP-03)", () => {
    expect(list.products).toHaveLength(2167);
    expect(list.supplier).toBe("3GE");
    expect(list.unreadRows).toBe(0);
  });

  it("RF-LP-06 leaves the VAT question open: the list does not say", () => {
    expect(list.isWithVat).toBeNull();
  });

  it("RF-LP-11 RF-LP-13 reads 3MADDFSA3904 with brand, unit price, bulk and bulk price", () => {
    expect(list.products.find(({ code }) => code === "3MADDFSA3904")).toEqual({
      code: "3MADDFSA3904",
      name: "3m Cinta Gpt-020f Delgada 12mm X 50 Mts",
      brand: "3M",
      presentation: null,
      barcodes: [],
      unitsPerPack: 12,
      listPriceE4: 334_210_000,
      supplierPriceE4: null,
      vatRateE2: 2100,
      quantityNote: "x 12 un. $ 31.749,95 c/u",
      offerPriceE4: null,
      offerUntilDay: null,
      unit: null,
      sheet: "Lista",
    });
  });

  it("RF-LP-11 inherits the brand of each group row; the catch-all «Varios» is no brand", () => {
    const brands = new Set(list.products.map(({ brand }) => brand));
    expect(brands.size).toBe(44);
    expect(brands).toContain("Tekbond");
    expect(brands).toContain(null);
    expect(brands).not.toContain("Varios");
  });

  it("RF-LP-14 keeps the symbolic $0,01 items with their price, for the import to mark them", () => {
    expect(list.products.filter(({ listPriceE4 }) => listPriceE4 === 100)).toHaveLength(5);
  });

  it("RF-LP-11 cleans the padding spaces of the descriptions", () => {
    expect(list.products.find(({ code }) => code === "AAENCICI2969")?.name).toBe(
      "Aa Cinta 988 Enmascarar 12mm X 50 Metros",
    );
  });

  it("RF-LP-13 writes no note when the bulk costs the same per unit", () => {
    expect(list.products.find(({ code }) => code === "3MADDFUG0752")?.quantityNote).toBeNull();
  });
});

describe("3GE parser parse: rows the sample does not have", () => {
  it("RF-AN-03 counts a row that looks like a product but has no price as unread", () => {
    const list = parser3ge.parse(book([["3M"], ["3MX1", "Cinta", null, 12, 10], [null, null]]), fileName);
    expect(list.products).toEqual([]);
    expect(list.unreadRows).toBe(1);
  });

  it("RF-LP-11 leaves units per pack and the note empty when the bulk is not written", () => {
    const [product] = parser3ge.parse(book([["3MX1", "Cinta", 5, null, null]]), fileName).products;
    expect(product).toMatchObject({
      brand: null,
      unitsPerPack: null,
      quantityNote: null,
      listPriceE4: 50_000,
    });
  });
});
