// Cases of a manual price far from the suggested one (RF-PR-10).
import { describe, expect, it } from "vitest";
import { manualPriceDeviation } from "./manualPriceDeviation";

describe("manualPriceDeviation", () => {
  it.each([
    { name: "RF-PR-10: within the threshold, no anomaly", manual: 1100, deviation: 0 },
    { name: "RF-PR-10: above the threshold, how much higher in whole %", manual: 1206, deviation: 21 },
    { name: "RF-PR-10: below the threshold, how much lower", manual: 700, deviation: -30 },
  ])("$name", ({ manual, deviation }) => {
    expect(manualPriceDeviation(manual, 1000, 10)).toBe(deviation);
  });
});
