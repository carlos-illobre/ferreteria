// GET /api/customers/debts (CU-14, CU-09, RF-CC-04, RF-VE-04): what each customer owes at today's prices, by its id,
// for Vender to show beside the customer of a sale.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { readAccounts } from "./readAccounts";

export const customerDebts = async (db: Kysely<Database>, now: Date): Promise<Record<string, number>> => {
  const { accounts } = await readAccounts(db, now, null);
  return Object.fromEntries(accounts.map(({ customer }) => [customer.id, customer.debt]));
};
