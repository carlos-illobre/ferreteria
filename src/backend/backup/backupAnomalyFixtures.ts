// Tests only (plan C17): the anomalies of the copies as they were opened, oldest first.
import type { Kysely } from "kysely";
import { backupAnomalyKinds } from "@shared/backup/backupAnomalyKinds";
import type { Database } from "@backend/db/schema";

export const openedAnomalies = async (
  db: Kysely<Database>,
): Promise<{ type: string; data: Record<string, unknown> }[]> => {
  const rows = await db
    .selectFrom("anomaly")
    .select(["type", "data"])
    .where("type", "in", Object.keys(backupAnomalyKinds))
    .orderBy("created_at")
    // Two of one instant: their ids say no order.
    .orderBy("type")
    .orderBy("data")
    .execute();
  return rows.map(({ type, data }) => ({ type, data: JSON.parse(String(data)) as Record<string, unknown> }));
};
