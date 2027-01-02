// RF-LP-22 ADR-0067 §8: each price is the one a person sees in the product's row, in real files read by the two readers.
import { expect, it } from "vitest";
import * as xlsx from "xlsx";
import { readBook } from "@backend/app/readBook";
import type { SheetFileKind } from "@backend/app/sheetApart";
import { sheetView } from "@backend/app/sheetView";
import { recipeWith } from "../recipe/recipeFixtures";
import type { RecipeFields } from "../recipe/recipeTypes";
import { runRecipe, type RecipeReading } from "../recipe/runRecipe";
import { seenBook, type SeenBook } from "./seenBook";
import { rebuild, unseenTitles } from "./rebuild";

interface Read {
  reading: RecipeReading;
  seen: SeenBook;
}

const readFile = async (
  bytes: Uint8Array,
  kind: SheetFileKind,
  fields: Partial<RecipeFields> = {},
): Promise<Read> => {
  const book = await readBook(bytes, kind);
  const reading = runRecipe(recipeWith({ fields }, { decimal: "," }), book, "lista");
  return { reading, seen: seenBook(await sheetView(bytes, kind)) };
};

type Change = (sheet: xlsx.WorkSheet) => void;
const nothing: Change = () => undefined;

const workbook = (rows: unknown[][], change: Change = nothing, origin = "A1"): Uint8Array => {
  const sheet = xlsx.utils.aoa_to_sheet([]);
  xlsx.utils.sheet_add_aoa(sheet, rows, { origin });
  // Without its first rows and columns, as some programs write it.
  if (origin !== "A1") sheet["!ref"] = `${origin}:H20`;
  change(sheet);
  const book = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(book, sheet, "Lista");
  return xlsx.write(book, { type: "buffer", bookType: "xlsx" }) as Uint8Array;
};

const head = ["Código", "Detalle", "Precio"];
const wrong = ({ reading, seen }: Read): (string | null)[][] =>
  rebuild(seen, reading.list.products).mismatches.map(({ code, datum, seen: text }) => [code, datum, text]);

it("RF-LP-22: with hidden columns before the price, merged headings and the sheet starting further down", async () => {
  const rows = [
    ["Código", "Detalle", "Interno", "Precio"],
    ["A1", "Martillo", 7, 1234.5],
    ["A2", "Pinza", 8, 20],
  ];
  const hide: Change = (sheet) => {
    sheet["!cols"] = [{}, {}, { hidden: true }, {}];
    sheet["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 0 } }];
  };
  const read = await readFile(workbook(rows, hide), "xlsx");
  expect(read.reading.list.products).toHaveLength(2);
  expect(wrong(read)).toEqual([]);
  const moved = await readFile(workbook(rows, nothing, "C4"), "xlsx");
  expect(moved.reading.list.products[0]?.place).toMatchObject({ row: 5, columns: { code: [2], price: [5] } });
  expect(wrong(moved)).toEqual([]);
  expect(unseenTitles(moved.seen, moved.reading.tables)).toEqual([]);
});

it("RF-LP-22: only the rounding of the cell's own format is allowed; General shows it all", async () => {
  const format =
    (z: string): Change =>
    (sheet) =>
      void Object.assign(sheet["C2"] as xlsx.CellObject, { z });
  const rows = [head, ["A1", "Martillo", 1234.5678]];
  for (const z of ["General", "#,##0.00", "#,##0", '"$" #,##0.0'])
    expect(wrong(await readFile(workbook(rows, format(z)), "xlsx"))).toEqual([]);
  // In thousands: it shows «1».
  expect(wrong(await readFile(workbook(rows, format("0,")), "xlsx"))).toEqual([["A1", "price", "1"]]);
});

it("RF-LP-22: a price in a hidden column or row is one nobody sees", async () => {
  const rows = [head, ["A1", "Martillo", 10], ["A2", "Pinza", 20]];
  const hidden = await readFile(
    workbook(rows, (sheet) => void (sheet["!cols"] = [{}, {}, { hidden: true }])),
    "xlsx",
  );
  expect(wrong(hidden)).toEqual([
    ["A1", "price", null],
    ["A2", "price", null],
  ]);
  const row = await readFile(
    workbook(rows, (sheet) => void (sheet["!rows"] = [{}, { hidden: true }])),
    "xlsx",
  );
  expect(wrong(row)).toEqual([
    ["A1", "code", null],
    ["A1", "name", null],
    ["A1", "price", null],
  ]);
});

it("RF-LP-22: amounts as text in English, in Argentina and in a CSV; one the column does not settle is not believed", async () => {
  const csv = (...rows: string[]): Uint8Array =>
    new TextEncoder().encode(["Código;Detalle;Precio", ...rows].join("\n"));
  const own = await readFile(csv("A1;Martillo;1.234,50", "A2;Pinza;99,90", "1003;Sierra;12"), "csv");
  expect(own.reading.list.products.map(({ listPriceE4 }) => listPriceE4)).toEqual([
    12_345_000, 999_000, 120_000,
  ]);
  expect(wrong(own)).toEqual([]);
  const english = await readFile(
    workbook([head, ["A1", "Martillo", "1,234.50"], ["A2", "B", "99.90"]]),
    "xlsx",
  );
  expect(wrong(english)).toEqual([]);
});

it("RF-LP-22: what was divided, or consulted in another table, is checked where it was read", async () => {
  const fields: Partial<RecipeFields> = {
    unitsPerPack: "Bulto",
    price: { from: "Precio", perPack: true },
    offer: { price: "Oferta" },
  };
  const rows = [
    [...head, "Bulto", "Oferta"],
    ["A1", "Martillo", 100, 3, 90],
  ];
  const read = await readFile(workbook(rows), "xlsx", fields);
  expect(read.reading.list.products[0]?.listPriceE4).toBe(333_333);
  expect(wrong(read)).toEqual([]);
  const [product] = read.reading.list.products;
  const changed = { ...(product as NonNullable<typeof product>), listPriceE4: 1_000_000, offerPriceE4: 1 };
  const data = (one: typeof changed): string[] =>
    rebuild(read.seen, [one]).mismatches.map(({ datum }) => datum);
  expect(data(changed)).toEqual(["price", "offer"]);
  const { place: _, ...without } = changed;
  expect(data(without as typeof changed)).toEqual(["code", "name", "price", "offer"]);
});

it("RF-LP-22: a title over the prices that is not the one seen", async () => {
  const read = await readFile(workbook([head, ["A1", "Martillo", 10]]), "xlsx");
  const tables = read.reading.tables.map((table) => ({
    ...table,
    titles: new Map([...table.titles, [2, "Precio sugerido"]]),
  }));
  expect(unseenTitles(read.seen, tables)).toEqual(["Precio sugerido"]);
  expect(read.seen.marksOf({ tab: "Otra", row: 1, column: 1 }).size).toBe(0);
  expect(read.seen.rowAt("Lista", 2)?.map(({ text }) => text)).toEqual(["A1", "Martillo", "10"]);
  expect(read.seen.rowAt("Lista", 99)).toBeNull();
});
