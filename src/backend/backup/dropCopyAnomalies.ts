// RF-CF-23: production's open anomalies about its copies come inside the copy, and preproduction, which makes none,
// must not show them. They go from the restored database before the app starts on it, never from the one in use; the
// reviewed ones stay as history.
import type { Kysely } from "kysely";
import { backupAnomalyKinds } from "@shared/backup/backupAnomalyKinds";
import type { Database } from "@backend/db/schema";

export const dropCopyAnomalies = async (restored: Kysely<Database>): Promise<void> => {
  await restored
    .deleteFrom("anomaly")
    .where("type", "in", Object.keys(backupAnomalyKinds))
    .where("reviewed_at", "is", null)
    .where("closed_at", "is", null)
    .execute();
};
