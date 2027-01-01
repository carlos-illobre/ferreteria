// Reading and checking a parameter of Administración (CU-02, RF-CF-02): typed on the screen and checked again by
// the server.
import type { ParamCell } from "./types";

// RF-CF-02: the value typed for a parameter, read in Spanish: «1.000» for pesos, «0,5» for decimals.
export const readParamValue = (cell: ParamCell, text: string): number | null => {
  const plain = cell.unit === "$" ? text.replace(/\./g, "") : text;
  const value = Number(plain.trim().replace(",", "."));
  return plain.trim() !== "" && Number.isFinite(value) ? value : null;
};

interface Range {
  min?: number;
  max?: number;
  decimals?: number;
}

const hasItsDecimals = ({ decimals }: Range, value: number): boolean =>
  decimals === undefined || Number(value.toFixed(decimals)) === value;

// CU-02: the range of a parameter; without a minimum, negatives are valid (a discount); without a maximum, any
// larger value is.
export const isParamInRange = (range: Range, value: number): boolean =>
  value >= (range.min ?? -Infinity) && value <= (range.max ?? Infinity) && hasItsDecimals(range, value);

const rangeText = ({ min, max }: Range): string => {
  if (min !== undefined && max !== undefined) return `Tiene que ser entre ${min} y ${max}`;
  return min === undefined ? `Tiene que ser ${max} o menos` : `Tiene que ser ${min} o más`;
};

// RF-CF-02: what the field says under a value it does not take.
export const paramProblemText = (cell: ParamCell, text: string): string => {
  const value = readParamValue(cell, text);
  if (value === null) return "Tiene que ser un número";
  return hasItsDecimals(cell, value) ? rangeText(cell) : `Como mucho, con ${cell.decimals} decimales`;
};

// The system validates the range before applying it (CU-02).
export const isParamValueValid = (cell: ParamCell, text: string): boolean => {
  const value = readParamValue(cell, text);
  return value !== null && isParamInRange(cell, value);
};
