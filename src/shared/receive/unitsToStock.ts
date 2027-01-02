// The units a receiving adds to the stock (CU-13, RF-IN-09, RF-VE-18), by how each product is sold.
import { saleUnits } from "../sell/saleUnits";
import { soldUnitOf } from "../sell/soldUnitOf";
import type { SaleUnit } from "../sell/types";
import type { ReceivedLine } from "./types";

export interface UnitsAdded {
  unit: SaleUnit | null;
  quantity: number;
}

// The units the stock gains (RF-IN-09: a box of 10 adds 10 units; RF-VE-18: a bag of 25 kg, 25 kg). Units always, and first.
export const unitsToStock = (lines: ReceivedLine[]): UnitsAdded[] =>
  saleUnits
    .map(({ unit }) => ({
      unit,
      quantity: lines
        .filter((line) => soldUnitOf(line, line) === unit)
        .reduce(
          (sum, { quantity, unitsPerPack, content }) => sum + quantity * unitsPerPack * (content ?? 1),
          0,
        ),
    }))
    .filter(({ unit, quantity }) => unit === null || quantity > 0);
