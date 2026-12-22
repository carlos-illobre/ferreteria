// ADR-0053 §7: the computer's QR codes live in memory (login/computerCodes.ts), so the table of codes nothing ever
// read or wrote goes (ADR-0021 §3: before production).
import type { Kysely } from "kysely";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema.dropTable("login_code").execute();
};
