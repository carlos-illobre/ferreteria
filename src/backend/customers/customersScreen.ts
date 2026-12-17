// GET /api/customers/customers (CU-14, RF-CC-02, RF-CC-04, RF-CC-07): every customer with what it owes at today's
// prices, and what the accounts collected in the last six months.
import type { Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import type { Database } from "@backend/db/schema";
import type { CustomersData } from "@shared/customers/types";
import { collectedByMonth } from "./collectedByMonth";
import { readAccounts } from "./readAccounts";

export const customersScreen = async (db: Kysely<Database>, now: Date): Promise<CustomersData> => {
  const [{ accounts }, collected] = await Promise.all([
    readAccounts(db, now, null),
    collectedByMonth(db, businessDay(now)),
  ]);
  return { customers: accounts.map(({ customer }) => customer), collected };
};
