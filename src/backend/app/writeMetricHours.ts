// Writes indicator hours to metric_hour (ADR-0024 §2). A restart within the hour, or the daily task, finds the
// row already there: it is read and added to in one transaction (ADR-0022 §5, read then write).
import type { Kysely } from "kysely";
import { forUpdate } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import { metricStats, type MetricStats } from "./metricStats";

export interface MetricHour {
  name: string;
  // Any instant of the hour.
  at: Date;
  stats: MetricStats;
}

export const writeMetricHours = async (db: Kysely<Database>, rows: MetricHour[]): Promise<void> => {
  await db.transaction().execute(async (trx) => {
    for (const { name, at, stats } of rows) {
      // The hour in UTC, «2026-12-16T15».
      const hour = at.toISOString().slice(0, 13);
      const where = trx
        .selectFrom("metric_hour")
        .selectAll()
        .where("name", "=", name)
        .where("hour", "=", hour);
      const saved = await forUpdate(where).executeTakeFirst();
      const total = saved
        ? metricStats.merge({ ...saved, buckets: JSON.parse(saved.buckets) }, stats)
        : stats;
      const row = { name, hour, ...total, buckets: JSON.stringify(total.buckets) };
      await trx
        .insertInto("metric_hour")
        .values(row)
        .onConflict((conflict) => conflict.columns(["name", "hour"]).doUpdateSet(row))
        .execute();
    }
  });
};
