// CU-03: the anomaly of a case that had gone away opens again when what closed it is undone (RF-VE-09). Glue over the anomalies
// module (ADR-0052 §8).
import type { Kysely } from "kysely";
import { reopenAnomaly as reopenKind } from "@modules/anomalies/server/reopenAnomaly";
import { anomalyKindsById } from "@shared/anomalies/anomalyCatalog";
import type { AnomalyType } from "@shared/anomalies/types";
import type { Database } from "@backend/db/schema";

export const reopenAnomaly = (
  db: Kysely<Database>,
  { type, key }: { type: AnomalyType; key: string },
): Promise<void> => reopenKind(db, { kind: anomalyKindsById[type], key });
