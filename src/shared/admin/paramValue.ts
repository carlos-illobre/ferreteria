// Reading and checking a parameter of Administración (CU-02, RF-CF-02): typed on the screen and checked again by
// the server.
import type { ParamCell } from "./types";

// RF-CF-02: the value typed for a parameter, read in Spanish: «1.000» for pesos, «0,5» for decimals.
export const readParamValue = (cell: ParamCell, text: string): number | null => {
  const plain = cell.unit === "$" ? text.replace(/\./g, "") : text;
  const value = Number(plain.trim().replace(",", "."));
  return plain.trim() !== "" && Number.isFinite(value) ? value : null;
};

// CU-02: the range of a parameter; without a minimum, negatives are valid (a discount).
export const isParamInRange = ({ min }: { min?: number }, value: number): boolean =>
  min === undefined || value >= min;

// The system validates the range before applying it (CU-02).
export const isParamValueValid = (cell: ParamCell, text: string): boolean => {
  const value = readParamValue(cell, text);
  return value !== null && isParamInRange(cell, value);
};
