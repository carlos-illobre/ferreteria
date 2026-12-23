// POST /api/customers/block (CU-14, RF-CC-06; ADR-0027 §2): a blocked customer buys no more on account, and keeps
// its history and what it owes; unblocked, it can again. Blocking one already blocked keeps the day it started.
import type { Context } from "hono";
import type { InferOutput } from "valibot";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import type { blockCustomerSchema } from "@shared/customers/schemas";
import type { CustomerAccount } from "@shared/customers/types";
import { customerNotFound, readAccount } from "./readAccount";

export const blockCustomer = async (
  c: Context<AppEnv>,
  { customerId, isBlocked }: InferOutput<typeof blockCustomerSchema>,
): Promise<CustomerAccount> => {
  const { db, clock } = c.var;
  const now = clock();
  const exists = await db.selectFrom("customer").select("id").where("id", "=", customerId).executeTakeFirst();
  if (!exists) throw customerNotFound();
  // The same route unblocks: the person's intent decides the type (ADR-0050 §1).
  if (!isBlocked) auditSummary({ type: "customers.unblocked" });
  await db
    .updateTable("customer")
    .set({ blocked_at: isBlocked ? now.toISOString() : null })
    .where("id", "=", customerId)
    .$if(isBlocked, (query) => query.where("blocked_at", "is", null))
    .execute();
  return readAccount(db, now, customerId);
};
