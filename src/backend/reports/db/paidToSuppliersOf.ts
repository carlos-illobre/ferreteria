// CU-16, RF-RE-02 «pagos»: the supplier invoices marked paid in some business days (CU-15, RF-CO-04).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";

export const paidToSuppliersOf = async (
  db: Kysely<Database>,
  range: { from: string; to: string },
): Promise<number> => {
  const { cents } = await db
    .selectFrom("supplier_invoice")
    .select((eb) => eb.fn.sum<number | string | null>("total_cents").as("cents"))
    .where("paid_day", ">=", range.from)
    .where("paid_day", "<=", range.to)
    .executeTakeFirstOrThrow();
  // PostgreSQL answers sums as text; null without payments.
  return Math.round(Number(cents) / 100);
};
