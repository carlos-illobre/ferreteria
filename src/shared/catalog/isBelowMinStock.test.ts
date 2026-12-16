// Cases of a product under its minimum stock (RF-IN-07).
import { describe, expect, it } from "vitest";
import { isBelowMinStock } from "./isBelowMinStock";

describe("isBelowMinStock", () => {
  it.each([
    { name: "RF-IN-07: under its minimum, it is suggested", stock: 2, minStock: 5, isBelow: true },
    { name: "RF-IN-07: at its minimum, it is not", stock: 5, minStock: 5, isBelow: false },
    {
      name: "RF-IN-07: the minimum is optional: without one, never",
      stock: 0,
      minStock: null,
      isBelow: false,
    },
    { name: "RF-IN-07: with an unknown stock, never", stock: null, minStock: 5, isBelow: false },
  ])("$name", ({ stock, minStock, isBelow }) => {
    expect(isBelowMinStock(stock, { location: null, minStock })).toBe(isBelow);
  });
});
