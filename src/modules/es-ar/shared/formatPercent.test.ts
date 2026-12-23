// Percents with a decimal comma: the count's progress (CU-11) and the orders' markups (CU-12).
import { describe, expect, it } from "vitest";
import { formatPercent } from "./formatPercent";

describe("formatPercent", () => {
  it.each<[number, string]>([
    [12.5, "12,5 %"],
    [21, "21 %"],
  ])("CU-12: %d → %s, as many decimals as it has", (value, text) => {
    expect(formatPercent(value)).toBe(text);
  });

  it("CU-12: fixed decimals", () => {
    expect(formatPercent(39.56, { decimals: 1 })).toBe("39,6 %");
    expect(formatPercent(4, { decimals: 1 })).toBe("4,0 %");
  });

  it("CU-11: progress figures go tight, with no space", () => {
    expect(formatPercent(62, { isTight: true })).toBe("62%");
  });
});
