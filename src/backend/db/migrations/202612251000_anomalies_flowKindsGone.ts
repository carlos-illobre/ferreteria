// RF-AN-03, ADR-0052 §2: voiding or returning a sale, a paper sale and the photos for the AI test stop being
// anomalies, so the rows already stored of those three kinds go (the only database is the test one, RNF-18). Only
// those three; run again, it changes nothing.
import type { Kysely } from "kysely";
import type { AnomalyTables } from "@modules/anomalies/server/tables";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await (db as Kysely<AnomalyTables>)
    .deleteFrom("anomaly")
    .where("type", "in", ["saleVoided", "paperSale", "aiExamples"])
    .execute();
};
