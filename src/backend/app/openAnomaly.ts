// CU-03, RF-AN-01: any use case registers an anomaly with this, once per key (the operation it is about), so
// detecting it again opens nothing new and registering it never fails the operation that found it. Glue over the
// anomalies module (ADR-0052 §8), typed by the data its kind declares.
import type { Kysely } from "kysely";
import { openAnomaly as openKind } from "@modules/anomalies/server/openAnomaly";
import type { AnomalyKindDeclaration } from "@modules/anomalies/shared/types";
import { anomalyKindsById } from "@shared/anomalies/anomalyCatalog";
import type { TypedAnomaly } from "@shared/anomalies/types";
import type { Database } from "@backend/db/schema";
import { anomalySetup } from "./anomalies";

// The type and its data (stored as JSON) as Anomalías reads them: @shared/anomalies/kinds.
export type NewAnomaly = TypedAnomaly & {
  // Unique within the type: the order, the sheet, the stock movement…
  key: string;
  // The product, file or amount it is about.
  subject: string;
  originId: string | null;
  // null when no one did it (a daily task, ADR-0037).
  userId: string | null;
  now: Date;
};

export const openAnomaly = async (db: Kysely<Database>, { type, ...anomaly }: NewAnomaly): Promise<void> => {
  const kind: AnomalyKindDeclaration = anomalyKindsById[type];
  await openKind(db, anomalySetup, { ...anomaly, kind });
};
