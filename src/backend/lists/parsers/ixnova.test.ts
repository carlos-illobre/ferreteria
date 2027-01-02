// CU-05: IXNOVA's parser against its sample (docs/analisis/muestras, control table) and small made-up books.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { SheetBook } from "@backend/app/readBook";
import { readBook } from "@backend/app/readBook";
import { ixnova } from "./ixnova";

const samples = "docs/analisis/muestras";
const fileName = "lista_precios_ixnova_14-8-2026.xlsx";

const load = (name: string): Promise<SheetBook> => readBook(readFileSync(`${samples}/${name}`), "xlsx");

const sample = await load(fileName);
// The other suppliers' samples, read once with its own: each reading is a process of its own (RNF-30).
const others = { erpa: await load("Lista ERPA.xlsx"), threeGe: await load("Lista 3GE 26-08-26.xlsx") };
const list = ixnova.parse(sample, fileName);
const product = (code: string): (typeof list.products)[number] | undefined =>
  list.products.find((item) => item.code === code);

const header = ["Marca", "Cod Articulo", "Descripción", "Precio IXNOVA", "Precio Unitario", "IVA"];
const book = (rows: (string | number | null)[][]): SheetBook => [
  { name: "Lista de precios", rows: [header, ...rows] },
];

describe("ixnova", () => {
  it("RF-LP-03: recognizes its sample and not the other suppliers' lists", () => {
    expect(ixnova.recognize(sample, fileName)).toBe(true);
    expect(ixnova.recognize(others.erpa, "Lista ERPA.xlsx")).toBe(false);
    expect(ixnova.recognize(others.threeGe, "Lista 3GE 26-08-26.xlsx")).toBe(false);
  });

  it("CU-05 control table: 38 products; 0096250/1 · FIXNOVA ADHESIVOS · 2.815,20 · without VAT · 21 %", () => {
    expect(list.supplier).toBe("IXNOVA");
    expect(list.products).toHaveLength(38);
    expect(list.unreadRows).toBe(0);
    expect(list.isWithVat).toBe(false);
    expect(product("0096250/1")).toMatchObject({
      brand: "FIXNOVA ADHESIVOS",
      listPriceE4: 28_152_000,
      vatRateE2: 2100,
      unitsPerPack: null,
      sheet: "Lista de precios",
    });
  });

  it("RF-LP-05: each product carries its own rate, 21 % or 10,5 %", () => {
    expect(product("00977-I")?.vatRateE2).toBe(1050);
    expect(list.products.filter((item) => item.vatRateE2 === 1050)).toHaveLength(4);
  });

  it("RF-LP-11: clean texts; no barcodes, presentation nor suggested price in this list", () => {
    expect(product("00MAD6X1.3/4")).toMatchObject({
      name: "MADERA 6x1.3/4 D XX C5000",
      barcodes: [],
      presentation: null,
      supplierPriceE4: null,
    });
  });

  it("RF-IN-09: units per pack from the presentation and unit prices, the roundest when rounding blurs it", () => {
    expect(product("00CVM001")).toMatchObject({ unitsPerPack: 6, listPriceE4: 14_025_400 });
    expect(product("00MAD6X1.3/4")).toMatchObject({ unitsPerPack: 5000, listPriceE4: 196_300 });
    expect(product("00MAD6X5/8")?.unitsPerPack).toBe(20_000);
    expect(product("0085/238")?.unitsPerPack).toBe(24);
  });

  it("RF-LP-13: the quantity discount of the description, as written, apart from the name", () => {
    expect(product("0096250/1")).toMatchObject({
      name: "CEMENTO DE CONTACTO FIXNOVA - 250 CC.",
      quantityNote: "Dcto. 10 x 6 Unds.",
    });
    expect(product("0097310/2")?.quantityNote).toBe("DCTO X 12-24U");
    expect(list.products.filter((item) => item.quantityNote)).toHaveLength(9);
  });

  it("RF-LP-16: the sheet's offers with their last day, per unit like the list price", () => {
    expect(product("0003GEL0001")).toMatchObject({ offerPriceE4: 10_499_200, offerUntilDay: "2026-09-01" });
    expect(product("00MAD6X1.3/4")?.offerPriceE4).toBe(157_002);
    expect(list.products.filter((item) => item.offerPriceE4 !== null)).toHaveLength(5);
    expect(product("0096250/1")).toMatchObject({ offerPriceE4: null, offerUntilDay: null });
    // The sample has one from 24 on, too.
    expect(product("0080280/1")).toMatchObject({
      offerPriceE4: null,
      quantityNote: "24 u. o más: $ 2.415,00 c/u, hasta el 1/9/2026",
    });
  });

  it("RF-LP-13 RF-LP-16: an offer from a quantity on is not the price of one: it is said with the quantity discounts", () => {
    const offers = {
      name: "Ofertas vigentes",
      rows: [["Marca", "Cod Articulo", "", "", "Oferta 1", ""]] as never[][],
    };
    const offer = (code: string, text: string) => [null, code, "", 100, text, "1/9/2026"] as never[];
    offers.rows.push(offer("01", "24 a 9999999 u.: $ 80,00 c/u"), offer("02", "6 a 11 u.: $ 90,00 c/u"));
    offers.rows.push(offer("03", "1 u. o más: $ 70,00 c/u"));
    const rows = [
      ["X", "01", "A", 100, 100, "21%"],
      ["X", "02", "B (Dcto. 5 x 3 Unds.)", 100, 100, "21%"],
      ["X", "03", "C", 100, 100, "21%"],
    ];
    const { products } = ixnova.parse([...book(rows), offers], fileName);
    expect(products.map(({ offerPriceE4, quantityNote }) => [offerPriceE4, quantityNote])).toEqual([
      [null, "24 u. o más: $ 80,00 c/u, hasta el 1/9/2026"],
      [null, "Dcto. 5 x 3 Unds. · 6 a 11 u.: $ 90,00 c/u, hasta el 1/9/2026"],
      [700_000, null],
    ]);
  });

  it("RF-LP-06: without the «SIN IVA» banner the parser does not know, so the user is asked", () => {
    expect(ixnova.parse(book([["X", "01", "A", 10, 10, "21%"]]), fileName).isWithVat).toBeNull();
  });

  it("RF-LP-11: a row without brand keeps it empty; group and blank rows are not products", () => {
    const parsed = ixnova.parse(
      book([["Grupo : 01- X", null, null, null, null, null], [], [" ", "01", "A", 10, 10, "21%"]]),
      fileName,
    );
    expect(parsed.products).toEqual([expect.objectContaining({ code: "01", brand: null })]);
  });

  it("RF-AN-03: rows with a code but no readable prices or rate count as unread", () => {
    const rows = [
      ["X", "01", "A", "consultar", 10, "21%"],
      ["X", "02", "B", 10, null, "21%"],
      ["X", "03", "C", 10, 10, "exento"],
    ];
    expect(ixnova.parse(book(rows), fileName)).toMatchObject({ products: [], unreadRows: 3 });
  });

  it("RF-LP-16: an offer without a price it can read is left out", () => {
    const offers = {
      name: "Ofertas vigentes",
      rows: [
        ["X", "Cod Articulo"],
        ["X", "01", "A", 10, "2x1", "1/9/2026"],
      ],
    };
    const parsed = ixnova.parse([...book([["X", "01", "A", 10, 10, "21%"]]), offers], fileName);
    expect(parsed.products[0]?.offerPriceE4).toBeNull();
  });
});
