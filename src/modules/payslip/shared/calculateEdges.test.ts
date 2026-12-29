// RF-RS-04 RF-RS-14 RF-RS-22: part of a week or of a month, and a month with something missing.
import { describe, expect, it } from "vitest";
import { calculate } from "./calculate";
import { paidValues } from "./commerceConcepts";
import { categoryOf, centsOf, factsOf, receiptOf } from "./commerceMonth";
import type { Concept, Values } from "./monthTypes";

describe("calculate: part of a week or of a month", () => {
  it("RF-RS-14: half the hours, half the pay (LCT art. 92 ter); the extra hour costs the same", () => {
    const cents = centsOf({ employment: { hours: 24 }, news: { extraMinutes50: 360, holidays: 1 } });
    expect(cents).toMatchObject({ basic: 66154550, raise: 4000000, extra50: 6772572, holiday: 3010032 });
  });

  it("RF-RS-14: a week with half an hour more works with any number of days", () => {
    const week = { hours: 37.5 };
    // 1.323.091 × 37,5 ÷ 48 × 15 ÷ 30.
    expect(centsOf({ employment: { ...week, startedOn: "2026-12-16" } }).basic).toBe(51683242);
    const starts = Array.from({ length: 31 }, (_, at) => `2026-12-${String(at + 1).padStart(2, "0")}`);
    const askeds = starts.flatMap((startedOn) =>
      [37.5, 48].flatMap((fullWeek) =>
        [0, 1].map((absences) => ({ employment: { ...week, fullWeek, startedOn }, news: { absences } })),
      ),
    );
    expect(askeds.filter((asked) => calculate(receiptOf(asked)).lines === null)).toEqual([]);
  });

  it("RF-RS-60: the hours up to the full week are paid plain, or with half on top if the accountant says so", () => {
    const asked = { employment: { hours: 24 }, news: { minutesAboveDay: 600 } };
    // 1.505.016,01 ÷ 200 × 10, and the sums' 113.750,00.
    expect(centsOf(asked)).toMatchObject({ aboveDay: 7525080, aboveDayFixed: 568750 });
    expect(centsOf({ ...asked, choices: { hasSurchargeAboveDay: true } })).toMatchObject({
      aboveDay: 11287620,
    });
  });

  it("RF-RS-14: starting on the 16th pays fifteen days, and its extra hours are still a whole month's", () => {
    const cents = centsOf({
      ...{
        employment: { startedOn: "2026-12-16", seniorityFrom: "2026-12-16" },
        news: { extraMinutes50: 60 },
      },
    });
    // 1.323.091 ÷ 2 and 80.000 ÷ 2; (1.323.091 + 110.257,58) ÷ 200 × 1,5.
    expect(cents).toMatchObject({ basic: 66154550, raise: 4000000, extra50: 1075011 });
  });

  it("RF-RS-60: one day of February is three of thirty, or one if the calendar counts", () => {
    const asked = { month: "2027-02", employment: { startedOn: "2027-02-28" } };
    expect(centsOf(asked).basic).toBe(13630910);
    expect(centsOf({ ...asked, choices: { partialMonth: "calendar" } }).basic).toBe(4543637);
  });
});

describe("calculate: what is missing", () => {
  it("RF-RS-04 RF-RS-22: a month out of the scale says what is missing, and gives no amount", () => {
    expect(calculate(factsOf({ month: "2027-06" }))).toEqual({
      ...{ lines: null, missing: ["basic", "raise", "recovery"], problems: [] },
    });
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
