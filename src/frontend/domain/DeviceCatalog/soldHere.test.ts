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
