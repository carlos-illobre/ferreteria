// CU-14 RF-CC-03: what charging says when what is owed went down since the payment was written; null once it is corrected.
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { isMoreThanOwed } from "@shared/customers/isMoreThanOwed";
import type { Account } from "./createAccount";

export const debtChangedText = ({ debtChanged, debt, amount }: Account): string | null => {
  if (!debtChanged.value) return null;
  if (!debt.value) return "Cambió lo que debe: ahora no debe nada.";
  return isMoreThanOwed(amount.value ?? 0, debt.value)
    ? `Cambió lo que debe: ahora son ${formatMoney(debt.value)}. Corregí cuánto paga.`
    : null;
};
