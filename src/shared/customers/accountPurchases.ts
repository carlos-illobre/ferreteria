// What each purchase on a customer's account owes today (CU-14, RF-CC-02, RF-CC-04, RF-CC-05).
import type { PriceFacts } from "../sell/types";
import { accountLinePrice } from "./accountLinePrice";
import type { PurchaseDebt } from "./imputePayment";
import type { CustomerAccount } from "./types";

// RF-LP-07: products are never deleted, so the product of every line is among them.
const productOf = (products: PriceFacts[], id: string): PriceFacts =>
  products.find((product) => product.id === id) as PriceFacts;

// RF-CC-02, RF-CC-04: what each purchase (the lines of one day) owes today, oldest first, less what
// a partial payment already paid of it (RF-CC-05).
export const accountPurchases = (account: CustomerAccount, products: PriceFacts[]): PurchaseDebt[] => {
  const debts = new Map<string, number>();
  account.lines.forEach((line) => {
    const owed = accountLinePrice(line, productOf(products, line.productId)) * line.quantity;
    debts.set(line.date, (debts.get(line.date) ?? 0) + owed);
  });
  return [...debts]
    .reverse()
    .map(([date, debt]) => ({ date, debt: Math.max(0, debt - (account.paidInPart[date] ?? 0)) }));
};
