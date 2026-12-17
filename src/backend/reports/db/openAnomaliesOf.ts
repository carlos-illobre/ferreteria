// CU-16, RF-RE-02 «anomalías abiertas»: the anomalies neither closed by themselves nor reviewed (CU-03).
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
