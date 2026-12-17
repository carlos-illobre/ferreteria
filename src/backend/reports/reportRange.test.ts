// The days of each period and of the one before up to the same point (CU-16, RF-RE-01, RF-RE-05, ADR-0023 §5).
import { describe, expect, it } from "vitest";
import type { ReportPeriod } from "@shared/reports/types";
import { reportRange } from "./reportRange";

// Wednesday 16 Dec 2026, 12:00 in Argentina.
const now = new Date("2026-12-16T15:00:00.000Z");
const at = (day: string): Date => new Date(`${day}T15:00:00.000Z`);

describe("reportRange", () => {
  it.each<[string, ReportPeriod, [string, string, string, string, string]]>([
    [
      "RF-RE-01: the day; RF-RE-05: yesterday up to this time",
      "day",
      ["2026-12-16", "2026-12-16", "2026-12-15", "2026-12-15", "2026-12-15T15:00:00.000Z"],
    ],
    [
      "RF-RE-01: the week from Monday; RF-RE-05: last week up to this weekday",
      "week",
      ["2026-12-14", "2026-12-16", "2026-12-07", "2026-12-09", "2026-12-09T15:00:00.000Z"],
    ],
    [
      "RF-RE-01: the month; RF-RE-05: the month before up to this day",
      "month",
      ["2026-12-01", "2026-12-16", "2026-11-01", "2026-11-16", "2026-11-16T15:00:00.000Z"],
    ],
    [
      "RF-RE-01: the year; RF-RE-05: the year before up to this date",
      "year",
      ["2026-01-01", "2026-12-16", "2025-01-01", "2025-12-16", "2025-12-16T15:00:00.000Z"],
    ],
  ])("%s", (_, period, [from, to, beforeFrom, beforeTo, until]) => {
    expect(reportRange(period, "2026-12-16", now)).toEqual({
      current: { from, to, until: now.toISOString() },
      before: { from: beforeFrom, to: beforeTo, until },
    });
  });

  it.each<[string, [ReportPeriod, string], [string, string]]>([
    [
      "RF-RE-05: a day the month before lacks is its last one",
      ["month", "2026-03-31"],
      ["2026-02-01", "2026-02-28"],
    ],
    [
      "RF-RE-05: in January, the month before is last year's December",
      ["month", "2026-01-10"],
      ["2025-12-01", "2025-12-10"],
    ],
    [
      "RF-RE-05: the 29th of February, a year before, is the 28th",
      ["year", "2028-02-29"],
      ["2027-01-01", "2027-02-28"],
    ],
    [
      "RF-RE-01: on Sunday the week is still the one from Monday",
      ["week", "2026-12-20"],
      ["2026-12-07", "2026-12-13"],
    ],
    ["RF-RE-01: on Monday the week starts that day", ["week", "2026-12-14"], ["2026-12-07", "2026-12-07"]],
  ])("%s", (_, [period, today], [from, to]) => {
    const { before } = reportRange(period, today, at(today));
    expect([before.from, before.to]).toEqual([from, to]);
    expect(before.until).toBe(at(to).toISOString());
  });
});
