// RF-LP-20 ADR-0067 §5: the day a file's name says.
import { expect, it } from "vitest";
import { dayInName } from "./dayInName";

it.each([
  ["lista_precios_14-8-2026.xlsx", "2026-08-14"],
  ["Lista 26-08-26.xlsx", "2026-08-26"],
  ["Lista 1.9.2026 (rev 1-9-26).xlsx", "2026-09-01"],
  ["Lista ERPA diciembre.xlsx", null],
  ["del 1-9-2026 al 30-9-2026.xlsx", null],
  ["Lista 45-13-2026.xlsx", null],
  ["tel 11-5555-0000.csv", null],
])("RF-LP-20: «%s» is of %s", (fileName, day) => {
  expect(dayInName(fileName)).toBe(day);
});
