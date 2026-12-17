// CU-16, RF-RE-02 «cobros»: what the customers paid of their accounts in some business days (CU-14, RF-CC-05).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";

export const collectedOf = async (
  db: Kysely<Database>,
  range: { from: string; to: string },
): Promise<number> => {
  const { cents } = await db
    .selectFrom("account_payment")
    .select((eb) => eb.fn.sum<number | string | null>("amount_cents").as("cents"))
    .where("day", ">=", range.from)
    .where("day", "<=", range.to)
    .executeTakeFirstOrThrow();
  // PostgreSQL answers sums as text; null without payments.
  return Math.round(Number(cents) / 100);
};
