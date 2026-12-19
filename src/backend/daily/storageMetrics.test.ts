// RNF-20 storage.used and db.growthPerMonth (ADR-0024 §2): measured once a day by the daily tasks (ADR-0037).
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { openDatabase } from "@backend/db/dialect";
import { migrate } from "@backend/db/migrate";
import { migrationFiles } from "@backend/db/migrationFiles";
import { dailyTask } from "./storageMetrics";

it("RNF-20 storage.used, db.growthPerMonth: the share of the disk in use and the size of the database", async () => {
  const dir = mkdtempSync(join(tmpdir(), "ferrebress-"));
  const db = openDatabase(join(dir, "ferrebress.db"));
  await migrate(db, migrationFiles);
  await dailyTask({ db, filesDir: dir, clock: () => new Date("2026-12-16T15:00:00.000Z") });
  const rows = await db
    .selectFrom("metric_hour")
    .select(["name", "hour", "count", "max"])
    .orderBy("name")
    .execute();
  expect(rows).toMatchObject([
    { name: "db.growthPerMonth", hour: "2026-12-16T15", count: 1 },
    { name: "storage.used", hour: "2026-12-16T15", count: 1 },
  ]);
  const [size, used] = rows.map((row) => row.max);
  expect(size).toBeGreaterThan(4096);
  expect(used).toBeGreaterThan(0);
  expect(used).toBeLessThanOrEqual(10_000);
  await db.destroy();
});
