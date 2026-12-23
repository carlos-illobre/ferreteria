// CU-03: some anomalies close by themselves when the case goes away (a pending sheet imported, CU-04; a late
// order received or cancelled, ADR-0037). Closing one that is closed or was never opened does nothing. Glue over
// the anomalies module (ADR-0052 §8).
import type { Kysely } from "kysely";
import { closeAnomaly as closeKind } from "@modules/anomalies/server/closeAnomaly";
import { anomalyKindsById } from "@shared/anomalies/anomalyCatalog";
import type { AnomalyType } from "@shared/anomalies/types";
import type { Database } from "@backend/db/schema";

export const closeAnomaly = async (
  db: Kysely<Database>,
  anomaly: { type: AnomalyType; key: string; now: Date },
): Promise<void> => {
  await closeKind(db, { kind: anomalyKindsById[anomaly.type], key: anomaly.key, now: anomaly.now });
};
