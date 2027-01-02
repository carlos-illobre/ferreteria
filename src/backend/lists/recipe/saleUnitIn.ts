// RF-LP-11, ADR-0067 §1: the unit a price is for, as a list names it («Mts.», «Kilo»); null: any other is by the unit.
import type { SheetCell } from "@backend/app/readBook";
import type { SaleUnit } from "@shared/sell/types";
import { foldCell } from "./foldText";

const names: [SaleUnit, string[]][] = [
  ["m", ["m", "mt", "mts", "mtr", "metro", "metros", "metro lineal"]],
  ["kg", ["k", "kg", "kgs", "kilo", "kilos", "kilogramo", "kilogramos"]],
  ["l", ["l", "lt", "lts", "litro", "litros"]],
];

export const saleUnitIn = (cell: SheetCell): SaleUnit | null => {
  const text = foldCell(cell).replace(/\.$/, "");
  return names.find(([, known]) => known.includes(text))?.[0] ?? null;
};
