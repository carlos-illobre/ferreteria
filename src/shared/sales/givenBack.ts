// RF-VE-08: what is given back to the customer when a purchase on account, paid in whole or in part, is voided or
// returned: what was paid above what the customer keeps, by the means it was paid with, the newest payment first.
import { sumBy } from "../arrays/sumBy";
import type { AccountPaid, PaidPart } from "./types";

interface Kept {
  lineId: string;
  quantity: number;
}

// Voided, nothing is kept. Less than half a peso is nothing, as in isPurchasePaid.
export const givenBack = ({ payments, worth }: AccountPaid, kept: Kept[]): PaidPart[] => {
  const paid = sumBy(payments, ({ amount }) => amount);
  const keeps = sumBy(kept, ({ lineId, quantity }) => quantity * (worth[lineId] ?? 0));
  let left = Math.round((paid - keeps) * 100) / 100;
  if (left < 0.5) return [];
  return payments.flatMap((payment) => {
    const amount = Math.min(payment.amount, left);
    left = Math.round((left - amount) * 100) / 100;
    return amount > 0 ? [{ ...payment, amount }] : [];
  });
};
