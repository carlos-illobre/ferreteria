// Cases of how a day is written on screen (RF-VE-05 paper sales, RF-VE-12 another day, CU-12 dates).
import { describe, expect, it } from "vitest";
import { dateText } from "./dateText";
import { dayMonth } from "./dayMonth";
import { dayMonthYear } from "./dayMonthYear";
import { isoOf } from "./isoOf";
import { weekdayName } from "./weekdayName";

describe("dates as the screens write them", () => {
  it("RF-VE-12: a day of this year in lists and notices", () => {
    expect(dayMonth("2026-12-04")).toBe("04/12");
  });

  it("CU-13: a day with its year", () => {
    expect(dayMonthYear("2026-12-09")).toBe("09/12/2026");
  });

  it.each([
    { name: "RF-VE-12: the weekday of another day", iso: "2026-12-10", isShort: false, weekday: "Jueves" },
    { name: "RF-VE-12: a Sunday, short", iso: "2026-12-13", isShort: true, weekday: "Dom" },
    { name: "RF-VE-12: a Wednesday, short", iso: "2026-12-16", isShort: true, weekday: "Mié" },
  ])("$name", ({ iso, isShort, weekday }) => {
    expect(weekdayName(iso, isShort)).toBe(weekday);
  });

  it("RF-VE-05: the field under a date", () => {
    expect(dateText("2026-12-14")).toBe("Lun 14/12/2026");
  });

  it("CU-12: the day picked in a calendar (month 0–11)", () => {
    expect(isoOf(2026, 0, 4)).toBe("2026-01-04");
  });
});
