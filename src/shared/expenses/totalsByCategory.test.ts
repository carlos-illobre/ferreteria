// Cases of the fixed costs by category and their total (CU-15, RF-RE-03).
import { describe, expect, it } from "vitest";
import { isTax } from "./isTax";
import { sumAmounts } from "./sumAmounts";
import { totalsByCategory } from "./totalsByCategory";
import type { FixedCost } from "./types";

const cost = (category: string, amount: number): FixedCost => ({
  id: `${category}${amount}`,
  category,
  name: category,
  paidOn: "2026-12-01",
  amount,
  isRecurring: false,
  receiptName: null,
});
const costs = [cost("Alquiler", 500), cost("Impuestos", 80), cost("Alquiler", 20)];

describe("fixed costs", () => {
  it("RF-RE-03: each category adds up, in the order it first shows", () => {
    expect(totalsByCategory(costs)).toEqual([
      ["Alquiler", 520],
      ["Impuestos", 80],
    ]);
  });

  it("RF-RE-03: the total of the costs", () => {
    expect(sumAmounts(costs)).toBe(600);
  });

  it.each([
    ["RF-RE-03: the taxes paid are the costs of «Impuestos»", "Impuestos", true],
    ["RF-RE-03: other categories are not taxes", "Servicios", false],
  ])("%s", (_, category, expected) => {
    expect(isTax({ category })).toBe(expected);
  });
});
