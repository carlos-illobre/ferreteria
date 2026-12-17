// CU-05 RF-LP-11 RF-LP-13: ERPA's parser against its sample (control table of docs/analisis/muestras/README.md).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import type { SheetBook } from "../parserContract";
import { erpa } from "./erpa";

const samples = "docs/analisis/muestras";

// Test-only: the import slice (V4) owns the real SheetJS → SheetBook reading.
const readBook = (file: string): SheetBook => {
  const workbook = XLSX.read(readFileSync(`${samples}/${file}`));
  return workbook.SheetNames.map((name) => ({
    name,
    rows: XLSX.utils.sheet_to_json<(string | number | null)[]>(workbook.Sheets[name] as XLSX.WorkSheet, {
      header: 1,
      defval: null,
      raw: true,
    }),
  }));
};

const sample = readBook("Lista ERPA.xlsx");
const header = sample[0]?.rows[0] ?? [];
const fixture = (rows: (string | number | null)[][]): SheetBook => [
  { name: "Principal", rows: [header, ...rows] },
];
const row = (overrides: Record<number, string | number | null>): (string | number | null)[] =>
  Object.assign(
    ["1", "comercio", "A1", "BULIT", "6", "Blister", "8", "Pinzas", "PINZA", 10, 16.09, 21.2, "779"],
    overrides,
  );

describe("erpa", () => {
  it("CU-05 RF-LP-03: recognizes ERPA's sample and declares the supplier", () => {
    expect(erpa.recognize(sample, "Lista ERPA.xlsx")).toBe(true);
    expect(erpa.parse(sample, "Lista ERPA.xlsx").supplier).toBe("ERPA");
  });

  it("CU-05 RF-LP-03: does not recognize the other samples", () => {
    expect(erpa.recognize(readBook("Lista 3GE 26-08-26.xlsx"), "Lista 3GE 26-08-26.xlsx")).toBe(false);
    const ixnova = "lista_precios_ixnova_14-8-2026.xlsx";
    expect(erpa.recognize(readBook(ixnova), ixnova)).toBe(false);
    expect(erpa.recognize([{ name: "Vacía", rows: [] }], "x.csv")).toBe(false);
  });

  it("CU-05: reads the 729 products of the sample, none unread", () => {
    const list = erpa.parse(sample, "Lista ERPA.xlsx");
    expect(list.products).toHaveLength(729);
    expect(list.unreadRows).toBe(0);
  });

  it("CU-05 RF-LP-11: the control example, with its texts cleaned", () => {
    const product = erpa.parse(sample, "Lista ERPA.xlsx").products.find((p) => p.code === "SBD TR PR 100 E");
    expect(product).toEqual({
      code: "SBD TR PR 100 E",
      name: "ADHESIVO DE CONTACTO SUPRABOND TRANSPARENTE PRECISIÓN 100 ML ESTUCHE",
      brand: "SUPRABOND",
      presentation: "100 ml, ESTUCHE",
      barcodes: ["7793300708860"],
      unitsPerPack: 12,
      listPriceE4: 73_999_021,
      supplierPriceE4: 119_064_400,
      vatRateE2: 2100,
      quantityNote: null,
      offerPriceE4: null,
      offerUntilDay: null,
      unit: null,
      sheet: "Principal",
    });
  });

  it("RF-LP-06: the list does not say whether prices include VAT, so the user is asked", () => {
    expect(erpa.parse(sample, "Lista ERPA.xlsx").isWithVat).toBeNull();
  });

  it("RF-IN-09: units per pack come out of CantidadCaja's free text", () => {
    const units = (text: string | null): number | null =>
      erpa.parse(fixture([row({ 4: text })]), "x.xlsx").products[0]?.unitsPerPack ?? null;
    expect(units("24")).toBe(24);
    expect(units("6  Unidades ")).toBe(6);
    expect(units("12 cajas exhibidoras")).toBe(12);
    expect(units("10 tiras x 5 unid.")).toBe(50);
    expect(units("6 cajas X 6 unidades")).toBe(36);
    expect(units("                ")).toBeNull();
    expect(units(null)).toBeNull();
  });

  it("RF-LP-11: a product without brand, presentation, barcode nor suggested price keeps them empty", () => {
    const [product] = erpa.parse(
      fixture([row({ 3: " ", 5: null, 6: "", 10: null, 12: null })]),
      "x.xlsx",
    ).products;
    expect(product).toMatchObject({ brand: null, presentation: null, barcodes: [], supplierPriceE4: null });
  });

  it("RF-LP-11: a product without description is named by its group", () => {
    const sierra = erpa.parse(sample, "Lista ERPA.xlsx").products.find((p) => p.code === "SIE S6 12");
    expect(sierra).toMatchObject({ name: "Sierras", presentation: '12"', unitsPerPack: 6 });
  });

  it("RF-AN-03: rows without code, name or price are counted unread; empty rows are skipped", () => {
    const list = erpa.parse(
      fixture([
        row({}),
        row({ 2: " " }),
        row({ 7: " ", 8: null }),
        row({ 9: "a consultar" }),
        [null, "  "],
        [],
      ]),
      "x.xlsx",
    );
    expect(list.products).toHaveLength(1);
    expect(list.unreadRows).toBe(3);
  });
});
