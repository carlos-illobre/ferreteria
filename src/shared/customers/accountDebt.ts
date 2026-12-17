// What a customer owes in total today (CU-14, RF-CC-04).
import type { PriceFacts } from "../sell/types";
import { accountPurchases } from "./accountPurchases";
import type { CustomerAccount } from "./types";

// RF-CC-04: all the customer owes at today's prices, to the peso.
export const accountDebt = (account: CustomerAccount, products: PriceFacts[]): number =>
  Math.round(accountPurchases(account, products).reduce((sum, { debt }) => sum + debt, 0));
