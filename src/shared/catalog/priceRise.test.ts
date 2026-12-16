// Cases of how much a list price changed over the months shown (CU-07, RF-LP-07).
import { describe, expect, it } from "vitest";
import { priceRise } from "./priceRise";

const month = (price: number): { month: string; price: number } => ({ month: "2026-01", price });

describe("priceRise", () => {
  it.each([
    ["RF-LP-07: a rise from the first month to the last, in whole percent", [100, 120, 138.4], 38],
    ["RF-LP-07: a fall is negative", [200, 150], -25],
    ["RF-LP-07: a single month did not change", [100], 0],
    ["RF-LP-07: without history, no change", [], 0],
  ])("%s", (_, prices, expected) => {
    expect(priceRise(prices.map(month))).toBe(expected);
  });
});
