// ADR-0060 §3: an account taken away: what its devices still keep never goes in by itself.
import type { Kysely } from "kysely";
import type { OfflineQueueTables } from "./tables";

export const closeAccountKeys = async (
  db: Kysely<OfflineQueueTables>,
  { userId, now }: { userId: string; now: Date },
): Promise<void> => {
  await db
    .updateTable("offline_key")
    .set({ closed_at: now.toISOString() })
    .where("user_id", "=", userId)
    .where("closed_at", "is", null)
    .execute();
};
