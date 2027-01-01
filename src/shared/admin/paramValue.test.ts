// Cases of reading and validating a parameter of Administración (CU-02, RF-CF-02).
import { describe, expect, it } from "vitest";
import { isParamValueValid, paramProblemText, readParamValue } from "./paramValue";
import type { ParamCell } from "./types";

const pesos: ParamCell = { id: "round", name: "Redondeo", unit: "$", initial: 100, min: 1 };
const percent: ParamCell = { id: "pay4", name: "Crédito", unit: "%", initial: 10 };
const versions: ParamCell = {
  id: "diagramVersions",
  name: "Versiones",
  unit: "versiones",
  initial: 20,
  min: 0,
  max: 50,
};
const rate: ParamCell = { id: "vat", name: "IVA", unit: "%", initial: 21, min: 0, max: 100, decimals: 2 };
const capped: ParamCell = { id: "pay4", name: "Crédito", unit: "%", initial: 10, max: 30 };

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
    { name: "RF-PR-16: a rate takes decimals", cell: rate, text: "10,5", isValid: true },
    { name: "RF-PR-16: two of them", cell: rate, text: "10,55", isValid: true },
    { name: "RF-PR-16: not three", cell: rate, text: "10,555", isValid: false },
    { name: "RF-PR-16: a rate goes up to 100", cell: rate, text: "100,1", isValid: false },
    { name: "RF-PN-07: a value at its maximum is valid", cell: versions, text: "50", isValid: true },
    { name: "RF-PN-07: a value over its maximum is rejected", cell: versions, text: "51", isValid: false },
  ])("$name", ({ cell, text, isValid }) => {
    expect(isParamValueValid(cell, text)).toBe(isValid);
  });
});

describe("paramProblemText", () => {
  it.each([
    {
      name: "RF-CF-02: what is not a number",
      cell: versions,
      text: "muchas",
      said: "Tiene que ser un número",
    },
    {
      name: "RF-PN-07: with a minimum and a maximum, both",
      cell: versions,
      text: "80",
      said: "Tiene que ser entre 0 y 50",
    },
    {
      name: "RF-PR-16: with too many decimals",
      cell: rate,
      text: "10,555",
      said: "Como mucho, con 2 decimales",
    },
    { name: "RF-PR-16: a rate over 100", cell: rate, text: "210", said: "Tiene que ser entre 0 y 100" },
    { name: "CU-02: with only a minimum", cell: pesos, text: "0", said: "Tiene que ser 1 o más" },
    { name: "CU-02: with only a maximum", cell: capped, text: "40", said: "Tiene que ser 30 o menos" },
  ])("$name", ({ cell, text, said }) => {
    expect(paramProblemText(cell, text)).toBe(said);
  });
});
