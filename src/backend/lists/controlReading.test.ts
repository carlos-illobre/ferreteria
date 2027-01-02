// ADR-0067 §6: a list read by its recipe compared with the old reader that knows its sheet, product by product.
import { afterEach, expect, it, vi } from "vitest";
import { controlReading } from "./controlReading";
import type { ParsedList } from "./parsedList";
import type { ParserContract } from "./parserContract";

const { parsers } = vi.hoisted(() => ({ parsers: [] as ParserContract[] }));
vi.mock("./parsers", () => ({ parsers }));
afterEach(() => void parsers.splice(0));

type Product = ParsedList["products"][number];
const product = (code: string, more: Partial<Product> = {}): Product => ({
  ...{
    code,
    name: "Mecha",
    brand: null,
    presentation: null,
    barcodes: [],
    unitsPerPack: null,
    listPriceE4: 15_000,
  },
  ...{ supplierPriceE4: null, vatRateE2: null, quantityNote: null, offerPriceE4: null, offerUntilDay: null },
  ...{ unit: null, sheet: "Lista", ...more },
});
const listOf = (products: Product[], more: Partial<ParsedList> = {}): ParsedList => ({
  ...{ supplier: "Acme", isWithVat: null, products, unreadRows: 0, ...more },
});
const reader = (parse: () => ParsedList): ParserContract => ({
  ...{ id: "acme", codeTitle: "Código", recognize: () => true, parse },
});
const control = (mine: ParsedList, theirs?: () => ParsedList) => {
  if (theirs) parsers.push(reader(theirs));
  return controlReading(
    mine,
    [
      { name: "Lista", rows: [], lostRows: 2 },
      { name: "Otra", rows: [] },
    ],
    "x.csv",
  );
};

it("ADR-0067 §6: the same: no difference; the rows the file lost count for both", () => {
  const list = listOf([product("A"), product("A", { name: "Repetido" })], { unreadRows: 2 });
  expect(control(list, () => listOf([product("A")]))).toEqual({
    productCount: 1,
    differenceCount: 0,
    differences: [],
  });
});

it("ADR-0067 §6: says what differs, as a person reads it", () => {
  const more = { listPriceE4: 12_500, brand: "Sur", vatRateE2: 2100, unitsPerPack: 12 };
  const mine = listOf([product("A", more), product("B", { name: "Broca" })], {
    isWithVat: false,
    unreadRows: 3,
  });
  const theirs = listOf([product("A"), product("C", { name: "Clavo" })], { isWithVat: true });
  const answer = control(mine, () => theirs);
  expect(answer).toMatchObject({ productCount: 2, differenceCount: 8 });
  expect(
    answer?.differences.map(({ product: of, what, recipe, reader: read }) => [of, what, recipe, read]),
  ).toEqual([
    ["Toda la lista", "IVA", "Sin IVA", "Con IVA"],
    ["Toda la lista", "Filas sin leer", "3", "2"],
    ["Mecha", "Marca", "Sur", "Sin marca"],
    ["Mecha", "Unidades por bulto", "12", "No lo dice"],
    ["Mecha", "Precio", "$ 1,25", "$ 1,50"],
    ["Mecha", "IVA", "21 %", "No lo dice"],
    ["Broca", "Producto", "$ 1,50", "No está"],
    ["Clavo", "Producto", "No está", "$ 1,50"],
  ]);
});

it("ADR-0067 §6: no reader knows it, or the one that does fails: there is no control, and the import goes on", () => {
  expect(control(listOf([]))).toBeNull();
  const broken = (): ParsedList => {
    throw new Error("broken");
  };
  expect(control(listOf([]), broken)).toBeNull();
});
