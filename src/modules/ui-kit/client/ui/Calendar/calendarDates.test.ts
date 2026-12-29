// The calendar's grid (CU-10 «otro día» of the cash box, CU-12 the order's date): the month of a day, moving by
// months across years, the days of a month in a week that starts on Monday, and the days that can be chosen.
import { describe, expect, it } from "vitest";
import { addMonths, isInRange, monthDays, MONTHS, monthOf } from "./calendarDates";

describe("calendarDates", () => {
  it("CU-10: a day's month, January being 0, named in Spanish", () => {
    expect(monthOf("2026-12-14")).toEqual({ year: 2026, month: 11 });
    expect(MONTHS[monthOf("2026-01-01").month]).toBe("Enero");
    expect(MONTHS).toHaveLength(12);
    expect(monthOf("2026-12")).toEqual({ year: 2026, month: 11 });
  });

  it("CU-12: moving by months crosses the year both ways", () => {
    expect(addMonths({ year: 2026, month: 11 }, 1)).toEqual({ year: 2027, month: 0 });
    expect(addMonths({ year: 2026, month: 0 }, -1)).toEqual({ year: 2025, month: 11 });
    expect(addMonths({ year: 2026, month: 5 }, 0)).toEqual({ year: 2026, month: 5 });
  });

  it("CU-10: the days of a month as ISO days, with the blanks before the 1st in a week from Monday", () => {
    const december = monthDays({ year: 2026, month: 11 });
    // 1 December 2026 is a Tuesday: one blank (Monday).
    expect(december.lead).toBe(1);
    expect(december.days).toHaveLength(31);
    expect([december.days[0], december.days.at(-1)]).toEqual(["2026-12-01", "2026-12-31"]);
    // 1 November 2026 is a Sunday: six blanks.
    expect(monthDays({ year: 2026, month: 10 }).lead).toBe(6);
    // 1 June 2026 is a Monday: none.
    expect(monthDays({ year: 2026, month: 5 }).lead).toBe(0);
    expect(monthDays({ year: 2028, month: 1 }).days).toHaveLength(29);
  });

  it("CU-12: only the days between the first and the last that can be chosen, either one may be missing", () => {
    const range = { min: "2026-12-10", max: "2026-12-20" };
    expect(
      ["2026-12-09", "2026-12-10", "2026-12-20", "2026-12-21"].map((day) => isInRange(day, range)),
    ).toEqual([false, true, true, false]);
    expect(isInRange("2020-01-01", { max: "2026-12-20" })).toBe(true);
    expect(isInRange("2030-01-01", { min: "2026-12-10" })).toBe(true);
    expect(isInRange("2030-01-01", {})).toBe(true);
    // A month or a year, when some of its days are.
    expect(["2026-11", "2026-12", "2027"].map((cell) => isInRange(cell, range))).toEqual([
      false,
      true,
      false,
    ]);
  });
});
