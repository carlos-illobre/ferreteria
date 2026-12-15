import type { Product } from "../sell/types";
import { accountPurchases } from "./accountPurchases";
import type { CustomerAccount } from "./types";

// RF-CC-04: all the customer owes at today's prices, to the peso.
export const accountDebt = (account: CustomerAccount, products: Product[]): number =>
  Math.round(accountPurchases(account, products).reduce((sum, { debt }) => sum + debt, 0));
