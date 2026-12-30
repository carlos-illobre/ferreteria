// docs/ux/lineamientos.md «Fechas», RF-GE-16: a day or a month typed in its box: what it is, and what is wrong with it.
import { expect, it } from "vitest";
import { chosenDate, dateKinds, dateProblem } from "./dateKinds";

const range = { min: "2026-12-10", max: "2026-12-20" };

it("RF-GE-16: what is typed is written with its bars", () => {
  expect(dateKinds.day.write(String(dateKinds.day.read("12122026")))).toBe("12/12/2026");
  expect(dateKinds.month.write(String(dateKinds.month.read("4-27")))).toBe("04/2027");
  expect(dateKinds.day.idle("2026-12-10")).toBe("Jue 10/12/2026");
  expect(dateKinds.month.idle("2027-04")).toBe("Abril 2027");
});

it("RF-GE-16: only a day within the limits is chosen on the calendar", () => {
  expect(chosenDate("day", "15/12/26", range)).toBe("2026-12-15");
  expect(chosenDate("day", "9/12/26", range)).toBeNull();
  expect(chosenDate("day", "15/12", range)).toBeNull();
  expect(chosenDate("month", "122026", { min: "2026-12" })).toBe("2026-12");
});

it.each([
  ["day", " ", range, null],
  ["day", "15/12/2026", range, null],
  ["day", "31/02/2026", range, "Esa fecha no se entiende: escribila 12/12/2026."],
  ["day", "09/12/2026", range, "Tiene que ser desde el 10/12/2026."],
  ["day", "21/12/2026", range, "Tiene que ser hasta el 20/12/2026."],
  ["day", "21/12/1950", {}, null],
  ["month", "13/2026", {}, "Ese mes no se entiende: escribilo 12/2026."],
  ["month", "12/1999", { min: "2000-01" }, "Tiene que ser desde 01/2000."],
] as const)("RF-GE-16: a %s, «%s»", (...[kind, typed, limits, problem]) => {
  expect(dateProblem(kind, typed, limits)).toBe(problem);
});
