// CU-03: quantities and percentages as Anomalías shows them, es-AR («9 un.», «2,5 m», «7 %»), the same way the
// screens write them with es-ar; amounts go through @modules/es-ar/shared/formatMoney.
import type { SaleUnit } from "@shared/sell/types";

const thousands = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 3 });

// A quantity in thousandths of its unit; «un.» when it is sold by the unit, or nothing when `isBare`.
export const quantity = (milli: number, unit: SaleUnit | null, isBare = false): string => {
  const figure = decimal.format(milli / 1000);
  return unit || !isBare ? `${figure} ${unit ?? "un."}` : figure;
};

export const percent = (value: number): string => `${decimal.format(Math.round(value))} %`;

export const count = (value: number): string => thousands.format(value);
