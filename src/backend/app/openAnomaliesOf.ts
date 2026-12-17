// CU-03, RF-AN-01: the anomalies neither closed by themselves nor reviewed: the menu's badge on Anomalías and, in
// Reportes, «anomalías abiertas» (CU-16, RF-RE-02).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";

export const openAnomaliesOf = async (db: Kysely<Database>): Promise<number> => {
  const { open } = await db
    .selectFrom("anomaly")
    .select((eb) => eb.fn.countAll<number | string>().as("open"))
    .where("closed_at", "is", null)
    .where("reviewed_at", "is", null)
    .executeTakeFirstOrThrow();
  // PostgreSQL answers counts as text.
  return Number(open);
};
