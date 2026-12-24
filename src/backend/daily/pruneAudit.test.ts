// RF-AU-15, RF-AU-02, RF-AU-13 (ADR-0050 §7, ADR-0037): the daily task deletes the activity older than the years in
// force, never sooner than a lowering was announced, all of it that day in batches of 1000; it leaves no entry, and
// the chain is still checked from the cut.
import { describe, expect, it } from "vitest";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import { sealEntry } from "@modules/audit/server/sealEntry";
import { verifyChain } from "@modules/audit/server/verifyChain";
import { dailyTask } from "./pruneAudit";

const sealedAt = async (app: TestApp, entries: readonly { id: string; at: string }[]): Promise<void> => {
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

const activityApp = async (entries: readonly { id: string; at: string }[]): Promise<TestApp> => {
  const app = await seededApp();
  await sealedAt(app, entries);
  return app;
};

const run = (app: TestApp, now: string): Promise<void> =>
  dailyTask({ db: app.db, clock: () => new Date(now), filesDir: app.filesDir });

const idsOf = async (app: TestApp): Promise<string[]> =>
  (await app.db.selectFrom("audit_entry").select("id").orderBy("seq").execute()).map(({ id }) => id);

const entries = [
  { id: "old", at: "2021-06-01T12:00:00.000Z" },
  { id: "mid", at: "2024-06-01T12:00:00.000Z" },
  { id: "new", at: "2026-12-01T12:00:00.000Z" },
];

describe("pruning the activity (daily)", () => {
  it("RF-AU-15: with 10 years, nothing that young goes", async () => {
    const app = await activityApp(entries);
    await run(app, "2026-12-16T15:00:00.000Z");
    expect(await idsOf(app)).toEqual(["old", "mid", "new"]);
  });

  it("RF-AU-15: lowered to 3 years, nothing goes until the seventh day; then what is older, and the chain is whole from the cut", async () => {
    const app = await activityApp(entries);
    await confirmedNow(app);
    await app.request("/api/audit/keeping", postJson({ years: 3 }));
    const kept = await idsOf(app);
    await run(app, "2026-12-22T15:00:00.000Z");
    expect(await idsOf(app)).toEqual(kept);
    await run(app, "2026-12-23T15:00:00.000Z");
    expect(await idsOf(app)).toEqual(["mid", "new", kept.at(-1)]);
    expect(await verifyChain(app.db)).toMatchObject({ ok: true, checked: 3 });
  });

  it("RF-AU-02: deleting leaves no entry; all that is overdue goes the same day, 1000 at a time", async () => {
    const app = await activityApp(
      Array.from({ length: 1002 }, (_, n) => ({ id: `e${n}`, at: "2010-01-01T12:00:00.000Z" })),
    );
    await sealedAt(app, [{ id: "young", at: "2026-12-16T12:00:00.000Z" }]);
    await run(app, "2026-12-16T15:00:00.000Z");
    expect(await idsOf(app)).toEqual(["young"]);
    expect(await verifyChain(app.db)).toMatchObject({ ok: true, checked: 1 });
  });
});
