// Cases of a count that differs from the stock (RF-IN-05).
import { describe, expect, it } from "vitest";
import type { Product } from "../sell/types";
import { isCountDifferent } from "./isCountDifferent";

const counted = { stock: 10, isCounted: true } as Product;

describe("isCountDifferent", () => {
  it.each([
    {
      name: "RF-IN-05: a counted product with another quantity is an anomaly",
      product: counted,
      quantity: 8,
      isDifferent: true,
    },
    { name: "RF-IN-05: the same quantity is not", product: counted, quantity: 10, isDifferent: false },
    { name: "RF-IN-05: nothing typed yet is not", product: counted, quantity: null, isDifferent: false },
    {
      name: "RF-IN-05: the first count of a product is not",
      product: { ...counted, isCounted: false },
      quantity: 8,
      isDifferent: false,
    },
  ])("$name", ({ product, quantity, isDifferent }) => {
    expect(isCountDifferent(product, quantity)).toBe(isDifferent);
  });
});
