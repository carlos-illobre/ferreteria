// RF-VE-03, RF-VE-04, RF-CC-06: the customers a sale can be made to (Vender, and the paper sales of Ventas del
// día), by name; a blocked customer no longer buys on account. Their debt is Clientes' (GET /api/customers/debts,
// CU-14): null here.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { Customer } from "@shared/sell/types";

export const saleCustomers = async (db: Kysely<Database>): Promise<Customer[]> => {
  const rows = await db
    .selectFrom("customer")
    .select(["id", "name", "invoice_type", "can_use_account", "blocked_at"])
    .orderBy("name")
    .execute();
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    invoiceType: row.invoice_type,
    canUseAccount: row.can_use_account === 1 && row.blocked_at === null,
    debt: null,
  }));
};
