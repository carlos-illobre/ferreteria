// Starts, orderly stops and crashes of the server (ADR-0024 §3, RNF-20 downtime.restore): no heartbeat, a start
// without a stop before it is a crash, from the last request served until that start.
import { Hono } from "hono";
import type { Kysely } from "kysely";
import { describe, expect, it, vi } from "vitest";
import { openDatabase } from "@backend/db/dialect";
import { migrate } from "@backend/db/migrate";
import { migrationFiles } from "@backend/db/migrationFiles";
import type { Database } from "@backend/db/schema";
import type { AppEnv } from "./appEnv";
import { startMetrics, type ServerMetrics } from "./metrics";

const migrated = async (): Promise<Kysely<Database>> => {
  const db = openDatabase(":memory:");
  await migrate(db, migrationFiles);
  return db;
};

// A server instance on the database, at the instant now() says.
const instance = async (
  db: Kysely<Database>,
  now: () => string,
): Promise<ServerMetrics & { app: Hono<AppEnv> }> => {
  const clock = (): Date => new Date(now());
  const metrics = await startMetrics({ db, clock });
  const app = new Hono<AppEnv>()
    .use(async (c, next) => {
      c.set("clock", clock);
      await next();
    })
    .use(metrics.middleware)
    .get("/api/screen", (c) => c.text("ok"));
  return { ...metrics, app };
};

const downtimes = (db: Kysely<Database>) =>
  db
    .selectFrom("metric_hour")
    .select(["hour", "count", "sum"])
    .where("name", "=", "downtime.restore")
    .execute();

describe("server runs", () => {
  it("ADR-0024 §3: a start without an orderly stop before it is a crash, from the last request served", async () => {
    const db = await migrated();
    let now = "2026-12-16T15:00:00.000Z";
    const crashed = await instance(db, () => now);
    now = "2026-12-16T15:10:20.000Z";
    await crashed.app.request("/api/screen");
    await vi.waitFor(async () =>
      expect(await db.selectFrom("server_run").select("last_request_at").execute()).toEqual([
        { last_request_at: now },
      ]),
    );
    // Another request in the same minute is not written again.
    now = "2026-12-16T15:10:50.000Z";
    await crashed.app.request("/api/screen");
    now = "2026-12-16T15:40:20.000Z";
    await instance(db, () => now);
    expect(await downtimes(db)).toEqual([{ hour: "2026-12-16T15", count: 1, sum: 30 * 60_000 }]);
  });

  it("ADR-0024 §3: an orderly stop writes the hour in course and the next start is no crash", async () => {
    const db = await migrated();
    let now = "2026-12-16T15:00:00.000Z";
    const first = await instance(db, () => now);
    await first.app.request("/api/screen");
    await first.stop();
    now = "2026-12-16T15:20:00.000Z";
    const second = await instance(db, () => now);
    await second.app.request("/api/screen");
    await second.stop();
    expect(await downtimes(db)).toEqual([]);
    // Two runs in the same hour add up in one row.
    expect(
      await db
        .selectFrom("metric_hour")
        .select(["count", "sum"])
        .where("name", "=", "activity.byHour")
        .execute(),
    ).toEqual([{ count: 2, sum: 2 }]);
  });
});
