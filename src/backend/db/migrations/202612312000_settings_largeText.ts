// RF-CF-28: whether each user reads in large text on the computer; empty until they choose. It adds a column (ADR-0021 §3).
import type { Kysely } from "kysely";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema.alterTable("user_preference").addColumn("is_large_text", "integer").execute();
};
