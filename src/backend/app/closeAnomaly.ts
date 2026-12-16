// CU-03: some anomalies close by themselves when the case goes away (a pending sheet imported, CU-04; a late
// order received or cancelled, ADR-0037). Closing one that is closed or was never opened does nothing.
import type { Kysely } from "kysely";
import type { AnomalyType } from "@shared/anomalies/types";
import type { Database } from "@backend/db/schema";
import { anomalyKey } from "./anomalyKey";

export const closeAnomaly = async (
  db: Kysely<Database>,
  anomaly: { type: AnomalyType; key: string; now: Date },
): Promise<void> => {
  await db
    .updateTable("anomaly")
    .set({ closed_at: anomaly.now.toISOString() })
    .where("key", "=", anomalyKey(anomaly.type, anomaly.key))
    .where("closed_at", "is", null)
    .execute();
};
