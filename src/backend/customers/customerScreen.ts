// GET /api/customers/customer/<id> (CU-14, RF-CC-02, RF-CC-04): one customer's account with the products of its
// lines, so the screen shows and explains each price; null when there is no such customer.
import type { Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import type { Database } from "@backend/db/schema";
import type { CustomerData } from "@shared/customers/types";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { accountPayments } from "./accountPayments";
import { readAccounts } from "./readAccounts";

export const customerScreen = async (
  db: Kysely<Database>,
  now: Date,
  id: string,
): Promise<CustomerData | null> => {
  const [{ accounts, products }, payments] = await Promise.all([
    readAccounts(db, now, id),
    accountPayments(db, id),
  ]);
  const [account] = accounts;
  return account ? { account: { ...account, payments }, products, today: dayMonth(businessDay(now)) } : null;
};
