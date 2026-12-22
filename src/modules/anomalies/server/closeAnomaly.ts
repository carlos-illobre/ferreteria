// What closes by itself when its case goes away (ADR-0052 §3, CU-03): the open anomaly of that key. Closing one that
// is closed or was never opened does nothing; a count kind's next time opens another.
import type { Kysely } from "kysely";
import type { AnomalyKindDeclaration } from "../shared/types";
import type { AnomalyTables } from "./tables";

export const closeAnomaly = async (
  db: Kysely<AnomalyTables>,
  anomaly: { kind: AnomalyKindDeclaration; key: string; now: Date },
): Promise<void> => {
  const caseKey = `${anomaly.kind.id}:${anomaly.key}`;
  await db
    .updateTable("anomaly")
    .set({ closed_at: anomaly.now.toISOString(), open_key: null })
    .where(anomaly.kind.repeat === "count" ? "open_key" : "key", "=", caseKey)
    .where("closed_at", "is", null)
    .execute();
};
