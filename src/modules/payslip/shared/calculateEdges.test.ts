// RF-RS-04 RF-RS-14 RF-RS-22: part of a week or of a month, and a month with something missing.
import { describe, expect, it } from "vitest";
import { calculate } from "./calculate";
import { paidValues } from "./commerceConcepts";
import { categoryOf, centsOf, factsOf, linesOf } from "./commerceMonth";
import type { Concept, Values } from "./monthTypes";

describe("calculate: part of a week or of a month", () => {
  it("RF-RS-14: half the hours, half the pay (LCT art. 92 ter); the extra hour costs the same", () => {
    const cents = centsOf({ employment: { hours: 24 }, news: { extraMinutes50: 360, holidays: 1 } });
    expect(cents).toMatchObject({ basic: 66154550, fixedSum: 5000000, extra50: 6724105, holiday: 2988491 });
  });

  it("RF-RS-14: starting on the 16th pays fifteen days, and its extra hours are still a whole month's", () => {
    const cents = centsOf({
      ...{
        employment: { startedOn: "2026-12-16", seniorityFrom: "2026-12-16" },
        news: { extraMinutes50: 60 },
      },
    });
    // 1.323.091 ÷ 2 and 100.000 ÷ 2; (1.323.091 + 100.000) ÷ 200 × 1,5.
    expect(cents).toMatchObject({ basic: 66154550, fixedSum: 5000000, extra50: 1067318 });
  });

  it("RF-RS-14: a month nobody worked in has no lines", () => {
    expect(linesOf({ employment: { startedOn: "2027-01-01" } })).toEqual([]);
  });
});

describe("calculate: what is missing", () => {
  it("RF-RS-04 RF-RS-22: a month out of the scale says what is missing, and gives no amount", () => {
    expect(calculate(factsOf({ month: "2027-06" }))).toEqual({ lines: null, missing: ["basic", "fixedSum"] });
  });

  it("RF-RS-04: a value nobody loaded is named once, though many lines need it", () => {
    const values: Values = { ...paidValues(categoryOf("salesB")), yearRate: [] };
    expect(calculate(factsOf({ values })).missing).toEqual(["yearRate"]);
  });

  it("ADR-0061 §2: a concept worked out on one that is not there is a mistake of the pack, not a zero", () => {
    const concepts: Concept[] = [
      { id: "lost", kind: "taxable", name: "Perdido", form: { type: "part", whole: 2 }, base: ["nowhere"] },
    ];
    expect(() => calculate(factsOf({ concepts }))).toThrow("nowhere");
  });
});
