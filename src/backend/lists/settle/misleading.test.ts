// RF-LP-21: the products a new format is asked about, when nobody knows where they are or their row is hidden.
import { expect, it } from "vitest";
import type { Product } from "./causeTypes";
import { misleading } from "./misleading";
import type { Settling } from "./settling";

const product = (code: string, price: number, place?: Product["place"]): Product => ({
  ...{ code, name: code, brand: null, presentation: null, barcodes: [], unitsPerPack: null, unit: null },
  ...{ listPriceE4: price, supplierPriceE4: null, vatRateE2: null, quantityNote: null, offerPriceE4: null },
  ...{ offerUntilDay: null, sheet: "Lista", ...(place ? { place } : {}) },
});
const settling = (products: Product[]): Settling =>
  ({
    products: new Map(products.map((one) => [one.code, one])),
    seen: { rowAt: () => null, marksOf: () => new Set() },
  }) as never;

it("RF-LP-21: the dearest and the cheapest, though nobody knows their rows", () => {
  const all = [product("A", 20_000), product("B", 90_000), product("C", 10_000)];
  expect(misleading(settling(all)).map(({ code }) => code)).toEqual(["A", "B", "C"]);
});

it("RF-LP-21: a hidden row has nothing to compare with", () => {
  const cell = { tab: "Lista", row: 2, column: 2 };
  const place = { row: 2, price: { cells: [cell], scale: 1 }, offer: null, columns: {}, far: {} };
  const all = [product("A", 20_000), product("B", 90_000, place)];
  expect(misleading(settling(all)).map(({ code }) => code)).toEqual(["B"]);
});
