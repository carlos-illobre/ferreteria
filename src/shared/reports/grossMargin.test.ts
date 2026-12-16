// Cases of the gross margin and the estimated result of a period (CU-16, RF-RE-02, RF-RE-03).
import { describe, expect, it } from "vitest";
import { grossMargin } from "./grossMargin";
import { periodResult } from "./periodResult";
import type { PeriodReport } from "./types";

const report = (sales: number, profit: number, fixedCosts = 0): PeriodReport =>
  ({ sales, profit, fixedCosts }) as PeriodReport;

describe("grossMargin", () => {
  it.each([
    ["RF-RE-02: the profit over the sales, in percent", report(2000, 500), 25],
    ["RF-RE-02: without sales there is no margin", report(0, 0), null],
  ])("%s", (_, each, expected) => {
    expect(grossMargin(each)).toBe(expected);
  });
});

describe("periodResult", () => {
  it.each([
    ["RF-RE-03: the profit less the fixed costs", report(2000, 500, 300), 200],
    ["RF-RE-03: fixed costs above the profit: a loss", report(2000, 500, 800), -300],
  ])("%s", (_, each, expected) => {
    expect(periodResult(each)).toBe(expected);
  });
});
