// CU-16, RF-RE-02 «deudas de clientes»: today, what every customer owes on account as Clientes says it (CU-14,
// RF-CC-04, RF-CC-05): the open account sales, their lines at today's price, less what payments already paid of each
// purchase. The same open sales, lines and debt rule as Clientes (backend/app, shared/customers).
import type { Kysely } from "kysely";
import { accountLinesOf } from "@backend/app/accountLinesOf";
import { accountProducts } from "@backend/app/accountProducts";
import { openSales } from "@backend/app/openSales";
import type { Database } from "@backend/db/schema";
import { accountDebt } from "@shared/customers/accountDebt";

export const customersOweOf = async (db: Kysely<Database>): Promise<number> => {
  const sales = await openSales(db, null);
  const ids = [...new Set(sales.flatMap(({ lines }) => lines.map(({ productId }) => productId)))];
  const products = await accountProducts(db, ids);
  const customers = [...new Set(sales.map(({ customerId }) => customerId))];
  return customers.reduce((sum, customer) => {
    const own = sales.filter(({ customerId }) => customerId === customer);
    return sum + accountDebt(accountLinesOf(own, products), products);
  }, 0);
};
