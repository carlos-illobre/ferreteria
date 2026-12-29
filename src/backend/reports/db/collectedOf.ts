// CU-16, RF-RE-02 «cobros»: what the customers paid of their accounts in some business days (CU-14, RF-CC-05), less
// what was given back to them in those days (RF-VE-08).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";

export const collectedOf = async (
  db: Kysely<Database>,
  range: { from: string; to: string },
): Promise<number> => {
  const centsIn = async (table: "account_payment" | "account_refund"): Promise<number> => {
    const { cents } = await db
      .selectFrom(table)
      .select((eb) => eb.fn.sum<number | string | null>("amount_cents").as("cents"))
      .where("day", ">=", range.from)
      .where("day", "<=", range.to)
      .executeTakeFirstOrThrow();
    // PostgreSQL answers sums as text; null without rows.
    return Number(cents);
  };
  const [paid, back] = await Promise.all([centsIn("account_payment"), centsIn("account_refund")]);
  return Math.round((paid - back) / 100);
};
