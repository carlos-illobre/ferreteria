// RF-RS-65 RNF-30: impossible facts say why, instead of a receipt or a failure.
import { describe, expect, it } from "vitest";
import { calculate } from "./calculate";
import { type Asked, inventedValue, receiptOf } from "./commerceMonth";

const problemsOf = (asked: Asked): readonly string[] | null => calculate(receiptOf(asked)).problems;

describe("facts that cannot be true", () => {
  it.each<[string, Asked]>([
    ["month", { month: "2026-13" }],
    ["month", { month: "enero" }],
    ["dates", { employment: { startedOn: "2026-02-30" } }],
    ["dates", { employment: { seniorityFrom: "" } }],
    ["dates", { employment: { leftOn: "31/12/2026" } }],
    ["leftBeforeStarting", { employment: { startedOn: "2026-12-10", leftOn: "2026-12-09" } }],
    ["notEmployed", { employment: { startedOn: "2027-01-01" } }],
    ["notEmployed", { employment: { leftOn: "2026-11-30" } }],
    ["hours", { employment: { hours: 0 } }],
    ["hours", { employment: { hours: -4 } }],
    ["hours", { employment: { hours: 60 } }],
    ["hours", { employment: { hours: 20.3 } }],
    ["hours", { employment: { hours: 48, fullWeek: Number.NaN } }],
    ["absences", { news: { absences: 31 } }],
    ["absences", { news: { absences: 0.5 } }],
    ["absences", { news: { absences: -1 } }],
    ["absences", { employment: { startedOn: "2026-12-16" }, news: { absences: 20 } }],
    ["news", { news: { extraMinutes50: -60 } }],
    ["news", { news: { extraMinutes100: 50_000 } }],
    ["news", { news: { holidays: 32 } }],
    ["news", { news: { minutesAboveDay: 60 } }],
    ["news", { news: { holidays: 16, holidaysOff: 16 } }],
    ["news", { news: { holidays: 2, holidaysOff: 1, absences: 29 } }],
    ["news", { employment: { startedOn: "2026-12-31" }, news: { holidaysOff: 2 } }],
    [
      "news",
      { employment: { startedOn: "2026-12-31" }, news: { extraMinutes50: 1000, extraMinutes100: 500 } },
    ],
    ["news", { month: "2027-02", news: { extraMinutes50: 40_321 } }],
    ["news", { employment: { leftOn: "2026-12-02" }, news: { holidays: 3 } }],
    // December 2026 touches five weeks, of 24 hours up to the 48; May 2027, six, of 4 hours up to the 48.
    ["news", { month: "2027-05", employment: { hours: 44 }, news: { minutesAboveDay: 1_441 } }],
    // Two days of the same week.
    ["news", { employment: { hours: 44, startedOn: "2026-12-30" }, news: { minutesAboveDay: 241 } }],
    ["news", { employment: { hours: 24 }, news: { minutesAboveDay: 7_201 } }],
    ["values", { values: { basic: inventedValue(-100) } }],
    ["values", { values: { basic: inventedValue(10_000_000_001) } }],
    ["values", { values: { hoursInMonth: inventedValue(0) } }],
    ["values", { values: { pensionRate: inventedValue(10_001) } }],
    ["values", { values: { workRiskSum: inventedValue(0.5) } }],
    ["corrections", { corrections: { nowhere: 1 } }],
    ["corrections", { corrections: { constructor: 1 } }],
    ["corrections", { corrections: { pension: -1 } }],
    ["corrections", { corrections: { absence: 1 } }],
    ["corrections", { corrections: { union: Number.NaN } }],
    ["corrections", { corrections: { union: 0.5 } }],
    ["corrections", { corrections: { union: 1e17 } }],
  ])("RF-RS-65: «%s» is what is wrong with %j", (problem, asked) => {
    expect(calculate(receiptOf(asked))).toEqual({ lines: null, missing: [], problems: [problem] });
  });

  it("RF-RS-65: says all that is wrong at once", () => {
    expect(problemsOf({ employment: { hours: 0 }, news: { absences: 40 } })).toEqual(["hours", "absences"]);
  });

  it("RF-RS-65: what is true at the edge has a receipt", () => {
    const edges: Asked[] = [
      { employment: { hours: 37.5 } },
      { news: { absences: 30 } },
      { employment: { startedOn: "2026-12-31" }, news: { absences: 1 } },
      { corrections: { union: 0 } },
      { employment: { startedOn: "2026-12-31" }, news: { holidays: 1 } },
      { news: { holidays: 1, absences: 30 } },
      { month: "2027-05", employment: { hours: 44 }, news: { minutesAboveDay: 1_440 } },
      { employment: { hours: 44, startedOn: "2026-12-30" }, news: { minutesAboveDay: 240 } },
      // From a Sunday to a Monday: two weeks.
      {
        employment: { hours: 44, startedOn: "2026-12-27", leftOn: "2026-12-28" },
        news: { minutesAboveDay: 480 },
      },
    ];
    // A month with a value missing has no lines either, but nothing in it is impossible.
    expect(edges.flatMap((asked) => problemsOf(asked) ?? [])).toEqual([]);
  });

  it("RF-RS-65: a net under zero is said", () => {
    const few = calculate(receiptOf({ employment: { hours: 2 } }));
    expect(few).toMatchObject({ warnings: ["netBelowZero"] });
    expect(calculate(receiptOf())).toMatchObject({ warnings: [] });
  });
});
