// RF-VE-13: the change, in cents, a cash register opens with unless somebody says another: the last opening's.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";

export const lastCashChange = async (db: Kysely<Database>): Promise<number> => {
  const last = await db
    .selectFrom("cash_register")
    .select("change_cents")
    .orderBy("day", "desc")
    .executeTakeFirst();
  return last?.change_cents ?? 0;
};
