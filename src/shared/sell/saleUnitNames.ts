// RF-VE-18: how a unit of sale is named, by the product's («un.»: null).
import { saleUnits, type SaleUnitNames } from "./saleUnits";
import type { SaleUnit } from "./types";

export const saleUnitNames = (unit: SaleUnit | null): SaleUnitNames =>
  saleUnits.find((one) => one.unit === unit) as SaleUnitNames;
