// How a parameter is written in Administración (CU-02, RF-CF-02).
import { expect, it } from "vitest";
import type { ParamCell } from "@shared/admin/types";
import { isUnitBefore, paramText, paramWithUnit } from "./paramText";

const cell = (unit?: string): ParamCell => ({
  id: "round",
  name: "X",
  initial: 0,
  ...(unit ? { unit } : {}),
});

it.each([
  {
    name: "pesos, with the thousands dot and the unit before",
    param: cell("$"),
    value: 1000,
    text: "$ 1.000",
  },
  { name: "dollars, with the unit before", param: cell("US$"), value: 10, text: "US$ 10" },
  { name: "a percent, with a decimal comma and the unit after", param: cell("%"), value: 0.5, text: "0,5 %" },
  { name: "a number without a unit, alone", param: cell(), value: 2, text: "2" },
])("CU-02: $name", ({ param, value, text }) => {
  expect(paramWithUnit(param, value)).toBe(text);
});

it("CU-02: the field shows the number alone; only $ and US$ go before it", () => {
  expect(paramText(cell("$"), 1500)).toBe("1.500");
  expect([isUnitBefore("$"), isUnitBefore("días"), isUnitBefore(undefined)]).toEqual([true, false, false]);
});
