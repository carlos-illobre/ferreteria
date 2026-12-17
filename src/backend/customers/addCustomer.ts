// POST /api/customers/add (CU-14, RF-CC-01): a new customer, with its invoice and whether it can use the account; it
// answers the customer as the list shows it.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { newId } from "@backend/app/newId";
import { uploadedHash } from "@backend/app/uploadedHash";
import type { CustomerSent, CustomerSummary } from "@shared/customers/types";
import { customerRow } from "./customerRow";
import { readAccount } from "./readAccount";

export const addCustomer = async (c: Context<AppEnv>, customer: CustomerSent): Promise<CustomerSummary> => {
  const { db, clock } = c.var;
  const now = clock();
  const id = newId(now);
  await db
    .insertInto("customer")
    .values({
      ...customerRow(customer, uploadedHash(c.var.filesDir, customer.logo)),
      id,
      blocked_at: null,
      created_at: now.toISOString(),
    })
    .execute();
  return (await readAccount(db, now, id)).customer;
};
