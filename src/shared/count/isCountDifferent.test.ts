// Cases of a count that differs from the stock (RF-IN-05, RF-AN-03).
import { describe, expect, it } from "vitest";
import { isCountDifferent } from "./isCountDifferent";

const counted = { stock: 10, isCounted: true };

describe("isCountDifferent", () => {
  it.each([
    {
      name: "RF-IN-05: a counted product with another quantity is an anomaly",
      quantity: 8,
      isDifferent: true,
    },
    { name: "RF-IN-05: the same quantity is not", quantity: 10, isDifferent: false },
    { name: "RF-IN-05: nothing typed yet is not", quantity: null, isDifferent: false },
    {
      name: "RF-AN-03: a difference under the threshold is not",
      quantity: 9,
      threshold: 2,
      isDifferent: false,
    },
    { name: "RF-AN-03: one that reaches it is", quantity: 12, threshold: 2, isDifferent: true },
    {
      name: "RF-AN-03: with a threshold of 0, any difference is",
      quantity: 10.5,
      threshold: 0,
      isDifferent: true,
    },
    {
      name: "RF-IN-05: the first count of a product is not",
      product: { stock: null, isCounted: false },
      quantity: 8,
      isDifferent: false,
    },
  ])("$name", ({ product = counted, quantity, threshold = 1, isDifferent }) => {
    expect(isCountDifferent(product, quantity, threshold)).toBe(isDifferent);
  });
});
