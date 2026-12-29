// What each purchase on a customer's account owes today (CU-14, RF-CC-02, RF-CC-04, RF-CC-05).
import type { PriceFacts } from "../sell/types";
import { accountLinePrice } from "./accountLinePrice";
import type { PurchaseDebt } from "./imputePayment";
import type { AccountOwed } from "./types";

// RF-CC-02, RF-CC-04: what each purchase (the lines of one day) owes today, oldest first, less what
// a partial payment already paid of it (RF-CC-05).
export const accountPurchases = (account: AccountOwed, products: PriceFacts[]): PurchaseDebt[] => {
  const byId = new Map(products.map((product) => [product.id, product]));
  const debts = new Map<string, number>();
  account.lines.forEach((line) => {
    // RF-LP-07: products are never deleted, so the product of every line is among them.
    const owed = accountLinePrice(line, byId.get(line.productId) as PriceFacts) * line.quantity;
    debts.set(line.date, (debts.get(line.date) ?? 0) + owed);
  });
  return [...debts]
    .reverse()
    .map(([date, debt]) => ({ date, debt: Math.max(0, debt - (account.paidInPart[date] ?? 0)) }));
};
