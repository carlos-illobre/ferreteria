// CU-02 RF-CF-02: how a parameter is written in its field and beside it.
import { formatThousands } from "@modules/es-ar/shared/formatThousands";
import type { ParamCell } from "@shared/admin/types";

// Units written before the number.
const before = new Set(["$", "US$"]);

export const isUnitBefore = (unit: string | undefined): boolean => before.has(unit ?? "");

// The value as the field shows it: thousands for pesos, a decimal comma otherwise.
export const paramText = (cell: ParamCell, value: number): string =>
  cell.unit === "$" ? formatThousands(value) : String(value).replace(".", ",");

// With its unit, as «Inicial $ 1.000» and «Volver a 300 %» say it.
export const paramWithUnit = (cell: ParamCell, value: number): string => {
  const text = paramText(cell, value);
  if (!cell.unit) return text;
  return isUnitBefore(cell.unit) ? `${cell.unit} ${text}` : `${text} ${cell.unit}`;
};
