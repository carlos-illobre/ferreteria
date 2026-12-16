// Cases of reading and validating a parameter of Administración (CU-02, RF-CF-02).
import { describe, expect, it } from "vitest";
import { isParamValueValid, readParamValue } from "./paramValue";
import type { ParamCell } from "./types";

const pesos: ParamCell = { id: "round", name: "Redondeo", unit: "$", initial: 100, min: 1 };
const percent: ParamCell = { id: "credit", name: "Crédito", unit: "%", initial: 10 };

describe("readParamValue", () => {
  it.each([
    { name: "RF-CF-02: pesos are read with the thousands dot", cell: pesos, text: "1.000", value: 1000 },
    { name: "RF-CF-02: a decimal is read with a comma", cell: percent, text: "0,5", value: 0.5 },
    { name: "RF-CF-02: a negative percent is a discount", cell: percent, text: " -5 ", value: -5 },
    { name: "RF-CF-02: an empty field has no value", cell: percent, text: "  ", value: null },
    { name: "RF-CF-02: what is not a number has no value", cell: percent, text: "diez", value: null },
  ])("$name", ({ cell, text, value }) => {
    expect(readParamValue(cell, text)).toBe(value);
  });
});

describe("isParamValueValid", () => {
  it.each([
    { name: "CU-02: a value at its minimum is valid", cell: pesos, text: "1", isValid: true },
    { name: "CU-02: a value under its minimum is rejected", cell: pesos, text: "0", isValid: false },
    {
      name: "CU-02: without a minimum, a negative is valid (a discount)",
      cell: percent,
      text: "-10",
      isValid: true,
    },
    { name: "CU-02: an empty field is rejected", cell: percent, text: "", isValid: false },
  ])("$name", ({ cell, text, isValid }) => {
    expect(isParamValueValid(cell, text)).toBe(isValid);
  });
});
