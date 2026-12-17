// CU-03, RF-AN-01: any use case registers an anomaly with this, once per key (the operation it is about), so
// detecting it again opens nothing new and registering it never fails the operation that found it.
import type { Kysely } from "kysely";
import type { TypedAnomaly } from "@shared/anomalies/anomalyData";
import type { Database } from "@backend/db/schema";
import { anomalyKey } from "./anomalyKey";
import { businessDay } from "./businessDay";
import { newId } from "./newId";

// The type and its data (stored as JSON) as Anomalías reads them: @shared/anomalies/anomalyData.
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

export const openAnomaly = async (db: Kysely<Database>, anomaly: NewAnomaly): Promise<void> => {
  await db
    .insertInto("anomaly")
    .values({
      id: newId(anomaly.now),
      type: anomaly.type,
      key: anomalyKey(anomaly.type, anomaly.key),
      subject: anomaly.subject,
      data: JSON.stringify(anomaly.data),
      origin_id: anomaly.originId,
      user_id: anomaly.userId,
      created_at: anomaly.now.toISOString(),
      day: businessDay(anomaly.now),
      closed_at: null,
      reviewed_at: null,
      reviewed_by: null,
      review_comment: null,
    })
    .onConflict((conflict) => conflict.column("key").doNothing())
    .execute();
};
