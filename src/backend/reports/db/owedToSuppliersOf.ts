// CU-16, RF-RE-02 «deudas con proveedores»: today, the supplier invoices not paid yet (CU-15, RF-CO-04).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";

export const owedToSuppliersOf = async (db: Kysely<Database>): Promise<number> => {
  const { cents } = await db
    .selectFrom("supplier_invoice")
    .select((eb) => eb.fn.sum<number | string | null>("total_cents").as("cents"))
    .where("paid_day", "is", null)
    .executeTakeFirstOrThrow();
  // PostgreSQL answers sums as text; null when every invoice is paid.
  return Math.round(Number(cents) / 100);
};
