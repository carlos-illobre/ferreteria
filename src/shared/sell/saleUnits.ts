// RF-VE-18, ADR-0023 §8: the units a product can be sold by, in the order the screens offer them, and how each one is named:
// in the list to pick from, after «por» and as it is counted.
import type { SaleUnit } from "./types";

export interface SaleUnitNames {
  unit: SaleUnit | null;
  many: string;
  one: string;
  short: string;
}

export const saleUnits: SaleUnitNames[] = [
  { unit: null, many: "Unidades", one: "unidad", short: "un." },
  { unit: "m", many: "Metros", one: "metro", short: "m" },
  { unit: "kg", many: "Kilos", one: "kilo", short: "kg" },
  { unit: "l", many: "Litros", one: "litro", short: "l" },
];
