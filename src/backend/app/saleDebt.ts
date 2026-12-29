// CU-14, RF-CC-04, RF-CC-05: what an account sale still owes today: its lines at today's price, less what payments
// already paid of it.
import type { AccountProduct } from "@shared/customers/types";
import type { OpenSale } from "./openSales";
import { saleOwed } from "./saleOwed";

export const saleDebt = (sale: OpenSale, products: ReadonlyMap<string, AccountProduct>): number =>
  Math.max(0, saleOwed(sale, products) - sale.paid);
