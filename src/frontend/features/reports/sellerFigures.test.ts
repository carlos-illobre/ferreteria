// RF-RE-06: what is said under the sales of each person.
import { expect, it } from "vitest";
import { sellerFigures } from "./sellerFigures";

it.each([
  [{ amount: 100_000, count: 3, profit: 40_000 }, "3 ventas · promedio $ 33.333 · ganancia $ 40.000"],
  [{ amount: 5000, count: 1, profit: -1000 }, "1 venta · promedio $ 5.000 · ganancia −$ 1.000"],
])("RF-RE-06: %o", (given, said) =>
  expect(sellerFigures({ id: "1", name: "Ana Prueba", ...given }).replaceAll("\u00a0", " ")).toBe(said),
);
