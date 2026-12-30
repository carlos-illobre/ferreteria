// CU-09 RF-VE-07: the quantity of a line, written by hand.
import { describe, expect, it } from "vitest";
import { typedQuantity } from "./typedQuantity";

const steps = { m: 0.5, kg: 0.1, l: 0.5 };
const typed = (texts: string[], product: Parameters<typeof typedQuantity>[1]): (number | null)[] =>
  texts.map((text) => typedQuantity(text, product, steps));

describe("RF-VE-07: a written quantity", () => {
  it("in whole units, only whole numbers", () => {
    const unit = { unit: null, saleStep: null };
    expect(typed(["12", " 3 ", "1000000"], unit)).toEqual([12, 3, 1_000_000]);
    expect(typed(["1,5", "0", "", "x", "-2", "1000001"], unit)).toEqual(Array(6).fill(null));
  });

  it("by the metre, the kilo or the litre, so many of its steps", () => {
    expect(typed(["2,5", "2,", "0.5", "0,78"], { unit: "m", saleStep: null })).toEqual([2.5, 2, 0.5, null]);
    expect(typed(["0,3", "0,78"], { unit: "kg", saleStep: null })).toEqual([0.3, null]);
    expect(typed(["0,75", "0,5", "0,6"], { unit: "m", saleStep: 0.25 })).toEqual([0.75, 0.5, null]);
  });
});
