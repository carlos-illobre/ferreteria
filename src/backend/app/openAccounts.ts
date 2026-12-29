// CU-14, RF-CC-04, RF-CC-05: each customer who owes, with its open account sales, its account as Clientes keeps it and
// what it owes today; and the products they took. One customer's, or every customer's. Clientes and Reportes (CU-16).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { groupBy } from "@shared/arrays/groupBy";
import { accountDebt } from "@shared/customers/accountDebt";
import type { AccountOwed, AccountProduct } from "@shared/customers/types";
import { accountLinesOf } from "./accountLinesOf";
import { openSales, type OpenSale } from "./openSales";
import { productIdsOf } from "./productIdsOf";
import { productsOfSales } from "./productsOfSales";

export interface OpenAccount extends AccountOwed {
  // Oldest first.
  sales: OpenSale[];
  debt: number;
}

export interface OpenAccounts {
  // By the customer's id; one who owes nothing is not there.
  byCustomer: Map<string, OpenAccount>;
  products: AccountProduct[];
}

export const openAccounts = async (
  db: Kysely<Database>,
  customerId: string | null,
): Promise<OpenAccounts> => {
  const sales = await openSales(db, customerId);
  const products = await productsOfSales(db, sales);
  const accountOf = (own: OpenSale[]): OpenAccount => {
    // Only the products they took: the debt rule goes over all it is given, for each customer (RNF-20).
    const priced = productIdsOf(own).map((id) => products.get(id) as AccountProduct);
    const owed = accountLinesOf(own, products);
    return { ...owed, sales: own, debt: accountDebt(owed, priced) };
  };
  const bySales = [...groupBy(sales, (sale) => sale.customerId)];
  return {
    byCustomer: new Map(bySales.map(([id, own]) => [id, accountOf(own)])),
    products: [...products.values()],
  };
};
