// A payment to a customer's account and what it pays (CU-14, RF-CC-05).
import type { Product } from "../sell/types";
import { accountPurchases } from "./accountPurchases";
import { imputePayment, type Imputation } from "./imputePayment";
import type { AccountPaymentMethod, CustomerAccount } from "./types";

export interface AccountPay {
  amount: number;
  method: AccountPaymentMethod;
  date: string;
}

// Less than half a peso left: the purchase is paid (amounts are typed to the peso).
const isPaid = ({ debt, paid }: Imputation): boolean => debt - paid < 0.5;

const coveredOf = (touched: Imputation[]): string => {
  const dates = touched.map(({ date }) => date).join(", ");
  const isPart = touched.some((each) => !isPaid(each));
  return `${touched.length > 1 ? "Compras del" : "Compra del"} ${dates}${isPart ? " (en parte)" : ""}`;
};

// RF-CC-03, RF-CC-05: the payment pays the oldest purchases first. A purchase paid in full leaves
// the account (at today's price, it no longer changes); one paid in part keeps what was paid.
export const payAccount = (
  account: CustomerAccount,
  products: Product[],
  pay: AccountPay,
): CustomerAccount => {
  const touched = imputePayment(accountPurchases(account, products), pay.amount).filter(
    ({ paid }) => paid > 0,
  );
  const paidDates = new Set(touched.filter(isPaid).map(({ date }) => date));
  const before = account.paidInPart;
  const partial = touched
    .filter(({ date }) => !paidDates.has(date))
    .map(({ date, paid }) => [date, (before[date] ?? 0) + paid] as const);
  const paidInPart = Object.fromEntries([
    ...Object.entries(before).filter(([date]) => !paidDates.has(date)),
    ...partial,
  ]);
  return {
    ...account,
    lines: account.lines.filter(({ date }) => !paidDates.has(date)),
    payments: [{ ...pay, covered: coveredOf(touched) }, ...account.payments],
    paidInPart,
  };
};
