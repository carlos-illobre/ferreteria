// POST /api/customers/remove (CU-14, RF-CC-01, RNF-08): «Deshacer» of a new customer takes it away, while nothing
// names it yet (no sale nor payment: its history is kept, RF-CC-06); its logo goes with it (ADR-0026 §3). One
// already gone is fine (a retried «Deshacer»).
import type { Context } from "hono";
import type { InferOutput } from "valibot";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import { deleteUnusedImages } from "@backend/app/deleteUnusedImages";
import type { removeCustomerSchema } from "@shared/customers/schemas";

export const removeCustomer = async (
  c: Context<AppEnv>,
  { customerId }: InferOutput<typeof removeCustomerSchema>,
): Promise<{ customerId: string }> => {
  const { db, filesDir } = c.var;
  // A change of state in one statement: only while no sale nor payment names it (ADR-0022 §5).
  const removed = await db
    .deleteFrom("customer")
    .where("id", "=", customerId)
    .where((eb) =>
      eb.and([
        eb.not(eb.exists(eb.selectFrom("sale").select("id").where("customer_id", "=", customerId))),
        eb.not(
          eb.exists(eb.selectFrom("account_payment").select("id").where("customer_id", "=", customerId)),
        ),
      ]),
    )
    .returning("logo_hash")
    .executeTakeFirst();
  if (removed) await deleteUnusedImages(db, filesDir, [removed.logo_hash]);
  else if (await db.selectFrom("customer").select("id").where("id", "=", customerId).executeTakeFirst())
    throw new ApiError(409, "customer_in_use", "Only a customer nothing names yet is taken away.");
  return { customerId };
};
