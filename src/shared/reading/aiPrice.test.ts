// RF-GE-08 RNF-23, ADR-0034 §6: what a reading costs: always the paid price of its day.
import { expect, it } from "vitest";
import { aiCostUsdE6, aiPriceOn } from "./aiPrice";

const flash = "gemini-3.8-flash" as const;
const million = { input: 1_000_000, output: 1_000_000 };

it("RNF-23: the price of each day, and the first one known before it", () => {
  expect(aiPriceOn(flash, "2026-12-31")).toMatchObject({ input: 0.75, output: 3.75 });
  expect(aiPriceOn(flash, "2027-01-01")).toMatchObject({ input: 1.5, output: 7.5 });
  expect(aiPriceOn(flash, "2020-01-01")).toMatchObject({ input: 0.75 });
});

it("RNF-23: in millionths of a dollar", () => {
  const lite = { model: "gemini-3.5-flash-lite", today: "2026-12-31" } as const;
  expect(aiCostUsdE6(lite, million)).toBe(2_800_000);
});
