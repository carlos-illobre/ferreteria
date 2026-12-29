// RF-RS-32: the chart's percentages add up to exactly 100.
import { describe, expect, it } from "vitest";
import { percentsOf } from "./percentsOf";

const inHundredths = (percents: readonly string[]): number =>
  percents.reduce((sum, text) => sum + Number(text.replace(/\D/g, "")), 0);

describe("percentsOf", () => {
  it("RF-RS-32: gives what is left by rounding to whoever lost the most", () => {
    expect(percentsOf([1, 1, 1])).toEqual(["33,34 %", "33,33 %", "33,33 %"]);
    expect(percentsOf([200, 100, 0])).toEqual(["66,67 %", "33,33 %", "0,00 %"]);
    expect(percentsOf([42462, 209_999_454_538])).toEqual(["0,00 %", "100,00 %"]);
  });

  it("RF-RS-32: any cost adds up to 100", () => {
    let seed = 7;
    const next = (): number => (seed = (seed * 48271) % 2147483647) % 200_000_000;
    for (let time = 0; time < 2000; time++) {
      expect(inHundredths(percentsOf(Array.from({ length: 9 }, next)))).toBe(10_000);
    }
  });
});
