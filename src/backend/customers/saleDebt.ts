// CU-14, RF-CC-04, RF-CC-05: what an account sale still owes today: its lines at today's price (shared rule), less
// what payments already paid of it.
import { accountLinePrice } from "@shared/customers/accountLinePrice";
import type { AccountProduct } from "@shared/customers/types";
import { accountLineOf } from "@backend/app/accountLineOf";
import type { OpenSale } from "@backend/app/openSales";

export const saleDebt = (sale: OpenSale, products: AccountProduct[]): number => {
  const owed = sale.lines.reduce((sum, line) => {
    const product = products.find(({ id }) => id === line.productId) as AccountProduct;
    const accountLine = accountLineOf(sale, line, product);
    return sum + accountLinePrice(accountLine, product) * accountLine.quantity;
  }, 0);
  return Math.max(0, owed - sale.paid);
};
