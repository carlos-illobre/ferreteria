// Quantities with a decimal comma, as the count writes them (CU-11).
import { describe, expect, it } from "vitest";
import { formatDecimal } from "./formatDecimal";

describe("formatDecimal", () => {
  it.each<[number, string]>([
    [12.5, "12,5"],
    [21, "21"],
    [0.25, "0,25"],
    [-1.5, "-1,5"],
  ])("CU-11: %d → %s", (value, text) => {
    expect(formatDecimal(value)).toBe(text);
  });
});
