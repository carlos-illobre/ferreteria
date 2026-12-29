// RF-RS-14: a month is 30 days; starting or leaving in the middle pays the days in between.
import { describe, expect, it } from "vitest";
import { daysWorked } from "./daysWorked";

const days = (month: string, startedOn: string, leftOn: string | null = null): number =>
  daysWorked(month, { startedOn, leftOn }, "thirty");

describe("daysWorked", () => {
  it("RF-RS-14: a whole month is 30 days, long or short", () => {
    expect(["2026-12", "2027-02", "2026-11"].map((month) => days(month, "2020-01-01"))).toEqual([30, 30, 30]);
  });

  it.each<[string, number]>([
    ["2026-12-01", 30],
    ["2026-12-02", 29],
    ["2026-12-16", 15],
    ["2026-12-30", 1],
    ["2026-12-31", 1],
    ["2027-01-01", 0],
  ])("RF-RS-14: started on %s: %d days of December", (startedOn, expected) => {
    expect(days("2026-12", startedOn)).toBe(expected);
  });

  it.each<[string, number]>([
    ["2026-12-01", 1],
    ["2026-12-15", 15],
    ["2026-12-31", 30],
    ["2026-11-30", 0],
    ["2027-01-10", 30],
  ])("RF-RS-14: left on %s: %d days of December", (leftOn, expected) => {
    expect(days("2026-12", "2020-01-01", leftOn)).toBe(expected);
  });

  it("RF-RS-14: the last day of a short month closes it, and both ends in one month count what is between", () => {
    expect(days("2027-02", "2020-01-01", "2027-02-28")).toBe(30);
    expect(days("2026-12", "2026-12-10", "2026-12-20")).toBe(11);
  });

  it("RF-RS-60: by the calendar, only the days there were; a whole month is still 30", () => {
    const count = (month: string, startedOn: string, leftOn: string | null = null): number =>
      daysWorked(month, { startedOn, leftOn }, "calendar");
    expect(count("2027-02", "2027-02-28")).toBe(1);
    expect(count("2026-12", "2026-12-02")).toBe(30);
    expect(count("2026-12", "2026-12-16", "2026-12-20")).toBe(5);
    expect(["2026-12", "2027-02"].map((month) => count(month, "2020-01-01"))).toEqual([30, 30]);
    expect(count("2026-12", "2020-01-01", "2026-12-15")).toBe(15);
  });
});
