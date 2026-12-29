// RF-CF-23, ADR-0060 §5: what production's devices kept without internet, and what waits there for a review, come inside the copy.
// Preproduction must not record a real sale, and a review is production's work: the keys, what arrived with them, the
// reviews and their open anomalies go from the restored database before the app starts on it.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";

export const dropOffline = async (restored: Kysely<Database>): Promise<void> => {
  await restored.deleteFrom("offline_review").execute();
  await restored.deleteFrom("offline_entry").execute();
  await restored.deleteFrom("offline_key").execute();
  await restored
    .deleteFrom("anomaly")
    .where("type", "=", "offlineForReview")
    .where("reviewed_at", "is", null)
    .execute();
};
