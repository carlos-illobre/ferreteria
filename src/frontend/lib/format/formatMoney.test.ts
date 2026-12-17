// Money as every screen writes it; a negative amount with its minus sign (CU-16 «Montos negativos»,
// docs/ux/lineamientos.md «Coherencia entre pantallas»).
import { describe, expect, it } from "vitest";
import { formatMoney } from "./formatMoney";
import { isNegativeMoney } from "./isNegativeMoney";

describe("formatMoney", () => {
  it.each<[number, string]>([
    [15387.7, "$ 15.388"],
    [0, "$ 0"],
    [-219164, "−$ 219.164"],
    [-0.4, "$ 0"],
    [-0.5, "−$ 1"],
  ])("CU-16: %d → %s", (value, text) => {
    expect(formatMoney(value)).toBe(text);
  });

  it("CU-16: an amount is negative, and shown in the error color, only when its pesos are", () => {
    expect([-219164, -1, -0.4, 0, 12].map(isNegativeMoney)).toEqual([true, true, false, false, false]);
  });
});
