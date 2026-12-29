// RF-RS-04 RF-RS-05: the amounts of the month that the accountant writes, and how each one stands.
import type { MonthAmounts } from "@modules/payslip/shared/settleMonth";
import { formatCents } from "./formatCents";

export type AmountId = keyof MonthAmounts;

export const amountNames: Readonly<Record<AmountId, string>> = {
  cashShortage: "Faltante de caja",
  driving: "Kilometraje",
  incomeTax: "Impuesto a las Ganancias",
};

export const sayAmount = (cents: number | undefined): string => {
  if (cents === undefined) return "Sin completar";
  return cents === 0 ? "No corresponde" : formatCents(cents);
};
