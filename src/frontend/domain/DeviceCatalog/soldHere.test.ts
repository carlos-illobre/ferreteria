// RF-SC-06: the stock on this device's screens without what it sold.
import { afterEach, expect, it } from "vitest";
import type { CatalogRow } from "@shared/catalog/types";
import { deviceRows } from "./deviceCatalog";
import { soldHere } from "./soldHere";

const before = deviceRows.value;
afterEach(() => void (deviceRows.value = before));

it("takes what was sold, once per line, and puts it back; what was never counted has no stock to take from", () => {
  const rows = [
    { id: "a", stock: 5 },
    { id: "b", stock: null },
    { id: "c", stock: 1 },
  ] as CatalogRow[];
  deviceRows.value = rows;
  const lines = [
    { productId: "a", quantity: 1 },
    { productId: "a", quantity: 2.5 },
    { productId: "b", quantity: 1 },
  ];
  soldHere(lines, 1);
  expect(deviceRows.value.map(({ stock }) => stock)).toEqual([1.5, null, 1]);
  soldHere(lines, -1);
  expect(deviceRows.value).toEqual(rows);
});

it("RF-VE-18: each line in the unit it was sold in: 1 bag is 25 kg, and 5 kg are 0,2 of a bag", () => {
  deviceRows.value = [
    { id: "a", stock: 100, unit: "kg", content: 25 },
    { id: "b", stock: 4, unit: null },
  ] as CatalogRow[];
  const bag = { productId: "a", quantity: 1, unit: null };
  const kilos = { quantity: 5, unit: "kg" as const, content: 25 };
  soldHere([bag, { productId: "a", ...kilos }, { productId: "b", ...kilos }], 1);
  expect(deviceRows.value.map(({ stock }) => stock)).toEqual([70, 3.8]);
  soldHere([bag, { productId: "a", ...kilos }, { productId: "b", ...kilos }], -1);
  expect(deviceRows.value.map(({ stock }) => stock)).toEqual([100, 4]);
});
