// docs/ux/lineamientos.md «Fechas», RF-GE-16: the pages of the calendar: days, months and years, and which ones are offered.
import { describe, expect, it } from "vitest";
import {
  type CalendarView,
  cellsOf,
  cellTexts,
  movedPage,
  neighborsOf,
  stepsOfKey,
  titleOf,
} from "./calendarPages";

const today = "2026-12-11";
const page = (view: CalendarView, year = 2026, month = 11) => ({ view, month: { year, month }, today });

describe("the pages of the calendar", () => {
  it("RF-GE-16: 2009 is on the first page of years, with this one", () => {
    const years = cellsOf(page("years"));
    expect([years.length, years[0], years.at(-1)]).toEqual([24, "2007", "2030"]);
    expect(titleOf(page("years", 2009))).toBe("2007 – 2030");
    expect(titleOf(movedPage(page("years"), -1))).toBe("1983 – 2006");
  });

  it("RF-GE-16: the months of a year and the days of a month", () => {
    expect(cellsOf(page("months"))).toHaveLength(12);
    expect(cellsOf(page("months", 2009))[2]).toBe("2009-03");
    expect(cellsOf(page("days"))[0]).toBe("2026-12-01");
    expect([titleOf(page("months")), titleOf(page("days"))]).toEqual(["2026", "Diciembre 2026"]);
    expect(cellTexts("2009-03")).toEqual({ short: "Mar", full: "Marzo 2009" });
    expect(cellTexts("2009")).toEqual({ short: "2009", full: "2009" });
  });

  it("RF-GE-16: a page with nothing to choose is not offered", () => {
    const range = { min: "2025-06-15", max: today };
    expect(neighborsOf(page("days"), range)).toEqual({ hasPrev: true, hasNext: false });
    expect(neighborsOf(page("months"), range)).toEqual({ hasPrev: true, hasNext: false });
    expect(neighborsOf(page("years"), range)).toEqual({ hasPrev: false, hasNext: false });
  });

  it("RF-GE-16: the page keys move a month, or with Shift a year, never to what cannot be chosen", () => {
    const steps = (key: string, shiftKey: boolean, view: CalendarView = "days"): number | null =>
      stepsOfKey({ key, shiftKey }, page(view), { max: today });
    expect(steps("PageUp", false)).toBe(-1);
    expect(steps("PageUp", true)).toBe(-12);
    expect(steps("PageUp", true, "months")).toBe(-1);
    expect(steps("PageDown", false)).toBe(0);
    expect(steps("Enter", false)).toBeNull();
  });
});
