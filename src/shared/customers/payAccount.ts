// A payment to a customer's account and what it pays (CU-14, RF-CC-05).
import type { PriceFacts } from "../sell/types";
import { accountPurchases } from "./accountPurchases";
import { coveredText } from "./coveredText";
import { imputePayment, type Imputation } from "./imputePayment";
import { isPurchasePaid } from "./isPurchasePaid";
import type { AccountPaymentMethod, CustomerAccount } from "./types";

export interface AccountPay {
  amount: number;
  method: AccountPaymentMethod;
  date: string;
}

const coveredOf = (touched: Imputation[]): string =>
  coveredText(
    touched.map(({ date }) => date),
    touched.some((each) => !isPurchasePaid(each)),
  );

// RF-CC-03, RF-CC-05: the payment pays the oldest purchases first. A purchase paid in full leaves
// the account (at today's price, it no longer changes); one paid in part keeps what was paid.
export const payAccount = (
  account: CustomerAccount,
  products: PriceFacts[],
  pay: AccountPay,
): CustomerAccount => {
  const touched = imputePayment(accountPurchases(account, products), pay.amount).filter(
    ({ paid }) => paid > 0,
  );
  const paidDates = new Set(touched.filter(isPurchasePaid).map(({ date }) => date));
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
