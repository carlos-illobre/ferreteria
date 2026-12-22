// Any operation of the host registers an anomaly with this (ADR-0052 §3, RF-AN-01, RF-AN-06). A once kind opens one
// per key, forever: finding it again does nothing. A count kind keeps one open per key and adds 1 each time, with the
// last time; reviewed or closed, the next time opens another. Both are a single insert that resolves its own
// conflict, so finding it again never fails the operation that found it.
import type { Kysely } from "kysely";
import type { GenericSchema, InferOutput } from "valibot";
import type { AnomalyKindDeclaration } from "../shared/types";
import type { AnomalySetup } from "./anomalySetup";
import type { AnomalyTables } from "./tables";

export interface NewAnomaly<S extends GenericSchema> {
  kind: AnomalyKindDeclaration<S>;
  // Unique within the kind: the order, the sheet, the error's signature…
  key: string;
  data: InferOutput<S>;
  subject: string;
  originId: string | null;
  userId: string | null;
  now: Date;
}

export const openAnomaly = async <S extends GenericSchema>(
  db: Kysely<AnomalyTables>,
  setup: AnomalySetup,
  anomaly: NewAnomaly<S>,
): Promise<void> => {
  const { kind, now } = anomaly;
  const id = setup.newId(now);
  const caseKey = `${kind.id}:${anomaly.key}`;
  const isCount = kind.repeat === "count";
  const at = now.toISOString();
  const insert = db.insertInto("anomaly").values({
    id,
    type: kind.id,
    key: isCount ? `${caseKey}:${id}` : caseKey,
    open_key: isCount ? caseKey : null,
    subject: anomaly.subject,
    data: JSON.stringify(anomaly.data),
    origin_id: anomaly.originId,
    user_id: anomaly.userId,
    created_at: at,
    day: setup.dayOf(now),
    last_at: at,
    occurrences: 1,
    closed_at: null,
    reviewed_at: null,
    reviewed_by: null,
    review_comment: null,
  });
  // The latest details stay (a new version with the same error shows its own).
  await (
    isCount
      ? insert.onConflict((conflict) =>
          conflict.column("open_key").doUpdateSet((eb) => ({
            occurrences: eb("anomaly.occurrences", "+", 1),
            last_at: eb.ref("excluded.last_at"),
            data: eb.ref("excluded.data"),
          })),
        )
      : insert.onConflict((conflict) => conflict.column("key").doNothing())
  ).execute();
};
