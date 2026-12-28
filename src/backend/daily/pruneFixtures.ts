// Tests only (ADR-0046): a record with old and new entries for the daily deletion of the activity, the task run at an
// instant (run: as on a server that has been running) and the entries left.
import { seededApp } from "@backend/app/seededApp";
import { knownClock } from "@backend/app/sureClockFixtures";
import type { TestApp } from "@backend/app/testApp";
import { sealEntry } from "@modules/audit/server/sealEntry";
import { dailyTask } from "./pruneAudit";

export const sealedAt = async (
  app: TestApp,
  entries: readonly { id: string; at: string }[],
): Promise<void> => {
  for (const { id, at } of entries) {
    const row = {
      id,
      at,
      user_id: app.userId,
      session_ref: null,
      device: "phone",
      ip: null,
      route: "POST /api/sell/charge",
    };
    const what = { type: "sell.charged", type_group: "Vender", device_at: null, reasons: "[]" };
    await sealEntry(app.db, {
      row: { ...row, ...what, outcome: "done", outcome_code: null, summary: null },
      changes: [],
      targets: [],
    });
  }
};

export const activityApp = async (entries: readonly { id: string; at: string }[]): Promise<TestApp> => {
  const app = await seededApp();
  await sealedAt(app, entries);
  return app;
};

export const task = (app: TestApp, now: string): Promise<void> =>
  dailyTask({ db: app.db, clock: () => new Date(now), filesDir: app.filesDir });

// The day before ran too and the clock is known, as on a server that has been running.
export const run = async (app: TestApp, now: string): Promise<void> => {
  const day = new Date(Date.parse(now) - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  await app.db
    .insertInto("daily_run")
    .values({ day, started_at: now })
    .onConflict((conflict) => conflict.column("day").doNothing())
    .execute();
  await knownClock(app.db, now);
  await task(app, now);
};

export const idsOf = async (app: TestApp): Promise<string[]> =>
  (await app.db.selectFrom("audit_entry").select("id").orderBy("seq").execute()).map(({ id }) => id);

export const entries = [
  { id: "old", at: "2021-06-01T12:00:00.000Z" },
  { id: "mid", at: "2024-06-01T12:00:00.000Z" },
  { id: "new", at: "2026-12-01T12:00:00.000Z" },
];
