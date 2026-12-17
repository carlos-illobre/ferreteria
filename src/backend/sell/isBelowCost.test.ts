// Cases of a sale below cost (RF-AN-03).
import { describe, expect, it } from "vitest";
import { isBelowCost } from "./isBelowCost";

describe("isBelowCost", () => {
  it.each([
    ["RF-AN-03: at the cost it is not below", [1000, 1000, 0], false],
    ["RF-AN-03: a cent under the cost, with no threshold, is", [999.99, 1000, 0], true],
    ["RF-AN-03: under the cost but within the threshold, it is not", [950, 1000, 10], false],
    ["RF-AN-03: under the cost by more than the threshold, it is", [890, 1000, 10], true],
  ] as const)("%s", (_, [unitPrice, cost, threshold], expected) => {
    expect(isBelowCost(unitPrice, cost, threshold)).toBe(expected);
  });
});
