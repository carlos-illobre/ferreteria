// POST /api/customers/save (CU-14, RF-CC-01, RF-VE-03; ADR-0027 §2): a customer's details as the seller left them;
// «Deshacer» sends the ones before. A new logo replaces the one before, which is deleted (ADR-0026 §3).
import type { Context } from "hono";
import type { InferOutput } from "valibot";
import type { AppEnv } from "@backend/app/appEnv";
import { forUpdate } from "@backend/db/dialect";
import type { saveCustomerSchema } from "@shared/customers/schemas";
import type { CustomerAccount } from "@shared/customers/types";
import { customerRow } from "./customerRow";
import { deleteUnusedLogo } from "./deleteUnusedLogo";
import { logoHashOf } from "./logoHashOf";
import { customerNotFound, readAccount } from "./readAccount";

export const saveCustomer = async (
  c: Context<AppEnv>,
  { customerId, ...customer }: InferOutput<typeof saveCustomerSchema>,
): Promise<CustomerAccount> => {
  const { db, clock, filesDir } = c.var;
  const logoHash = logoHashOf(c, customer.logo);
  const before = await db.transaction().execute(async (trx) => {
    const row = await forUpdate(
      trx.selectFrom("customer").select("logo_hash").where("id", "=", customerId),
    ).executeTakeFirst();
    if (!row) throw customerNotFound();
    await trx
      .updateTable("customer")
      .set(customerRow(customer, logoHash))
      .where("id", "=", customerId)
      .execute();
    return row;
  });
  if (before.logo_hash !== logoHash) await deleteUnusedLogo(db, filesDir, before.logo_hash);
  return readAccount(db, clock(), customerId);
};
