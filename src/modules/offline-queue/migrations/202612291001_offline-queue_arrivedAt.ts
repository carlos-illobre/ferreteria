// ADR-0060 §5: the index that counts what an account sent in the last hour.
import type { Kysely } from "kysely";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema.createIndex("offline_entry_arrived").on("offline_entry").column("arrived_at").execute();
};
