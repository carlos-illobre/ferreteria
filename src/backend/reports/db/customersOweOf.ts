// CU-16, RF-RE-02 «deudas de clientes»: today, what every customer owes on account as Clientes says it (CU-14,
// RF-CC-04, RF-CC-05): the open account sales, their lines at today's price, less what payments already paid of each
// purchase. The same open sales, lines and debt rule as Clientes (backend/app, shared/customers).
import type { Kysely } from "kysely";
import { accountLinesOf } from "@backend/app/accountLinesOf";
import { accountProducts } from "@backend/app/accountProducts";
import { openSales } from "@backend/app/openSales";
import type { Database } from "@backend/db/schema";
import { groupBy } from "@shared/arrays/groupBy";
import { sumBy } from "@shared/arrays/sumBy";
import { accountDebt } from "@shared/customers/accountDebt";
import type { AccountProduct } from "@shared/customers/types";

export const customersOweOf = async (db: Kysely<Database>): Promise<number> => {
  const sales = await openSales(db, null);
  const ids = [...new Set(sales.flatMap(({ lines }) => lines.map(({ productId }) => productId)))];
  const products = await accountProducts(db, ids);
  const byId = new Map(products.map((product) => [product.id, product]));
  return sumBy([...groupBy(sales, ({ customerId }) => customerId).values()], (own) => {
    // Each customer with only the products they took: the rules look them up in the list they are given.
    const bought = new Set(own.flatMap(({ lines }) => lines.map(({ productId }) => productId)));
    const priced = [...bought].map((id) => byId.get(id) as AccountProduct);
    return accountDebt(accountLinesOf(own, priced), priced);
  });
};
