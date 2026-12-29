// RF-RS-04 RF-RS-05: the amounts of the month that the accountant writes, and how each one stands.
import type { MonthAmounts } from "@modules/payslip/shared/settleMonth";
import { formatCents } from "./formatCents";

export type AmountId = keyof MonthAmounts;

export const amountNames: Readonly<Record<AmountId, string>> = {
  cashShortage: "Faltante de caja",
  driving: "Kilometraje",
  incomeTax: "Impuesto a las Ganancias",
  bonus: "Aguinaldo",
  vacation: "Vacaciones",
  finalPay: "Liquidación final: lo que paga aportes",
  finalPayFree: "Liquidación final: lo que no paga aportes",
};

const taken = "Los descuentos y lo que paga el comercio se calculan.";
// What goes in it, where its name does not say it all.
export const amountHints: Readonly<Partial<Record<AmountId, string>>> = {
  bonus: `En bruto. ${taken}`,
  vacation: `Lo que se suma, en bruto: el sueldo del mes ya está entero. ${taken}`,
  finalPay: `En bruto, por ejemplo el aguinaldo en proporción. ${taken}`,
  finalPayFree: "Por ejemplo, las vacaciones que no se tomó y las indemnizaciones.",
};

export const sayAmount = (cents: number | undefined): string => {
  if (cents === undefined) return "Sin completar";
  return cents === 0 ? "No corresponde" : formatCents(cents);
};
