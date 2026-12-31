// CU-10 RF-VE-12: the text of the button that says which day is seen.
import { describe, expect, it } from "vitest";
import { shownDayText } from "./shownDayText";

describe("shownDayText", () => {
  it("RF-VE-12: today says so, with its date", () => {
    expect(shownDayText({ date: "2026-12-10", pastLabel: null })).toBe("Hoy · jue 10/12");
  });

  it("RF-VE-12: another day, its weekday and date alone", () => {
    expect(shownDayText({ date: "2026-12-09", pastLabel: "Miércoles 09/12" })).toBe("Miércoles 09/12");
  });
});
