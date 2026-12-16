// Reading and checking a parameter typed in Administración (CU-02, RF-CF-02).
import type { ParamCell } from "./types";

// RF-CF-02: the value typed for a parameter, read in Spanish: «1.000» for pesos, «0,5» for decimals.
export const readParamValue = (cell: ParamCell, text: string): number | null => {
  const plain = cell.unit === "$" ? text.replace(/\./g, "") : text;
  const value = Number(plain.trim().replace(",", "."));
  return plain.trim() !== "" && Number.isFinite(value) ? value : null;
};

// The system validates the range before applying it (CU-02).
export const isParamValueValid = (cell: ParamCell, text: string): boolean => {
  const value = readParamValue(cell, text);
  return value !== null && (cell.min === undefined || value >= cell.min);
};
