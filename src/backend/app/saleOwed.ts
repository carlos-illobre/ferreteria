// CU-14, RF-CC-04: what the lines of an account sale, without what came back, are worth at today's price (shared rule),
// before what payments paid of it.
import { accountLinePrice } from "@shared/customers/accountLinePrice";
import type { AccountProduct } from "@shared/customers/types";
import { accountLineOf } from "./accountLineOf";
import type { OpenSale } from "./openSales";

export const saleOwed = (sale: OpenSale, products: AccountProduct[]): number =>
  sale.lines.reduce((sum, line) => {
    const product = products.find(({ id }) => id === line.productId) as AccountProduct;
    const accountLine = accountLineOf(sale, line, product);
    return sum + accountLinePrice(accountLine, product) * accountLine.quantity;
  }, 0);
