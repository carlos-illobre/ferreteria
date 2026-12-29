// RF-RS-09, docs/ux/lineamientos.md «Fechas»: a day and a month are read however they are typed.
import { expect, it } from "vitest";
import { typedDay } from "./typedDay";
import { typedMonth } from "./typedMonth";

it.each([
  ["12/12/2026", "2026-12-12"],
  ["12122026", "2026-12-12"],
  ["12-12-2026", "2026-12-12"],
  ["12.12.2026", "2026-12-12"],
  [" 1/3/20 ", "2020-03-01"],
  ["150395", "1995-03-15"],
  ["29/02/2024", "2024-02-29"],
  ["29/02/2026", null],
  ["31/04/2026", null],
  ["12/13/2026", null],
  ["00/12/2026", null],
  ["12/12-2026", null],
  ["1212", null],
  ["12/12/202", null],
  ["1212202", null],
  ["hoy", null],
  ["", null],
])("RF-RS-09: the day «%s» is %s", (typed, day) => {
  expect(typedDay(typed)).toBe(day);
});

it.each([
  ["04/2027", "2027-04"],
  ["4-27", "2027-04"],
  ["042027", "2027-04"],
  ["13/2027", null],
  ["00/2027", null],
  ["0427", null],
  ["", null],
])("RF-RS-30: the month «%s» is %s", (typed, month) => {
  expect(typedMonth(typed)).toBe(month);
});
