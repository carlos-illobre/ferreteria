// RNF-20 storage.used and db.growthPerMonth (ADR-0024 §2), once a day with its first request (ADR-0037): the
// share of the disk in use, in hundredths of a percent, and the size of the database in bytes (the growth is
// the difference between days).
import { statfs } from "node:fs/promises";
import { dirname } from "node:path";
import { metricStats } from "@backend/app/metricStats";
import { writeMetricHours } from "@backend/app/writeMetricHours";
import { databaseStorage } from "@backend/db/dialect";
import type { DailyTask } from "./runDailyTasks";

export const dailyTask: DailyTask = async ({ db, clock }) => {
  const { file, bytes } = await databaseStorage(db);
  // The disk that holds the database (the working folder for an in-memory one).
  const disk = await statfs(dirname(file));
  const at = clock();
  await writeMetricHours(db, [
    {
      name: "storage.used",
      at,
      stats: metricStats.ofSample((10_000 * (disk.blocks - disk.bfree)) / disk.blocks),
    },
    { name: "db.growthPerMonth", at, stats: metricStats.ofSample(bytes) },
  ]);
};
