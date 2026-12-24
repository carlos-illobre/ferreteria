// RF-AU-15, RF-AU-02, RF-AU-13 (ADR-0050 §7, ADR-0037): the daily task deletes the activity older than the years in
// force, never sooner than a lowering was announced, all of it that day in batches of 1000; it leaves no entry, and
// the chain is still checked from the cut.
import { describe, expect, it } from "vitest";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { noticesOf } from "@backend/app/noticesOf";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import { sealEntry } from "@modules/audit/server/sealEntry";
import { verifyChain } from "@modules/audit/server/verifyChain";
import { checkChain } from "@backend/app/auditChainCheck";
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

const task = (app: TestApp, now: string): Promise<void> =>
  dailyTask({ db: app.db, clock: () => new Date(now), filesDir: app.filesDir });

// The day before ran too, as on a server that runs every day.
const run = async (app: TestApp, now: string): Promise<void> => {
  const day = new Date(Date.parse(now) - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  await app.db
    .insertInto("daily_run")
    .values({ day, started_at: now })
    .onConflict((conflict) => conflict.column("day").doNothing())
    .execute();
  await task(app, now);
};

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
    await app.request("/api/audit/keeping", postJson({ years: 3, seen: { years: 10, checkDays: 7 } }));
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

  it("S4 SRV-5: the cut its own deletion left is remembered", async () => {
    const app = await activityApp(entries);
    await run(app, "2026-12-16T15:00:00.000Z");
    expect(await app.db.selectFrom("audit_chain_check").selectAll().execute()).toEqual([]);
    await app.db
      .insertInto("param")
      .values({ id: "audit.years", value_e4: 30_000, updated_at: "2026-01-01T00:00:00.000Z" })
      .execute();
    await run(app, "2026-12-17T15:00:00.000Z");
    const head = await app.db.selectFrom("audit_head").selectAll().executeTakeFirstOrThrow();
    expect(await app.db.selectFrom("audit_chain_check").select(["cut_seq", "cut_hash"]).execute()).toEqual([
      { cut_seq: head.pruned_seq, cut_hash: head.pruned_hash },
    ]);
  });

  it("S4 SRV-6: years read from outside the range (0) count as the initial 10 and delete nothing that young", async () => {
    const app = await activityApp(entries);
    await app.db
      .insertInto("param")
      .values({ id: "audit.years", value_e4: 0, updated_at: "2020-01-01T00:00:00.000Z" })
      .execute();
    await run(app, "2026-12-16T15:00:00.000Z");
    expect(await idsOf(app)).toEqual(["old", "mid", "new"]);
  });

  it("S4 SRV-15: a day that does not follow the last one closely (clock ahead, app off) deletes nothing", async () => {
    const app = await activityApp(entries);
    await app.db
      .insertInto("daily_run")
      .values({ day: "2026-12-16", started_at: "2026-12-16T15:00:00.000Z" })
      .execute();
    await task(app, "2037-12-16T15:00:00.000Z");
    expect(await idsOf(app)).toEqual(["old", "mid", "new"]);
  });

  it("S4 SRV-15: a database without the days it ran (a restored copy) counts a waiting lowering again, with its notice", async () => {
    const app = await activityApp(entries);
    const saved = "2026-11-01T15:00:00.000Z";
    await app.db
      .insertInto("param")
      .values([
        { id: "audit.years", value_e4: 30_000, updated_at: saved },
        { id: "audit.yearsBefore", value_e4: 100_000, updated_at: saved },
      ])
      .execute();
    await task(app, "2026-12-16T15:00:00.000Z");
    expect(await idsOf(app)).toEqual(["old", "mid", "new"]);
    const notices = await noticesOf(app.db, {
      permissions: new Set(["audit.manage"]),
      now: new Date("2026-12-16T15:00:00.000Z"),
      places: ["users"],
    });
    expect(notices.map(({ text }) => text)).toEqual([
      "Se cambió cuánto se guarda la actividad: de 10 a 3 años, rige desde el 23 de diciembre.",
    ]);
    await run(app, "2026-12-22T15:00:00.000Z");
    expect(await idsOf(app)).toEqual(["old", "mid", "new"]);
    await run(app, "2026-12-23T15:00:00.000Z");
    expect(await idsOf(app)).toEqual(["mid", "new"]);
  });

  it("S4 SRV-15: without a lowering saved, a database without days only waits for the next one", async () => {
    const app = await activityApp(entries);
    await task(app, "2026-12-16T15:00:00.000Z");
    expect(await idsOf(app)).toEqual(["old", "mid", "new"]);
  });

  it("S4 UI-5 SRV-9: a check and a deletion never run at once: the check finds the chain whole", async () => {
    const app = await activityApp([
      ...Array.from({ length: 2200 }, (_, n) => ({ id: `o${n}`, at: "2010-01-01T12:00:00.000Z" })),
      ...Array.from({ length: 200 }, (_, n) => ({ id: `y${n}`, at: "2026-12-16T12:00:00.000Z" })),
    ]);
    // Whichever starts first, the other waits for it: never a deletion in the middle of a check.
    const [, found] = await Promise.all([run(app, "2026-12-16T15:00:00.000Z"), checkChain(app.db)]);
    expect(found.broken).toEqual([]);
    expect(await idsOf(app)).toHaveLength(200);
    const [again] = await Promise.all([checkChain(app.db), run(app, "2026-12-17T15:00:00.000Z")]);
    expect([again.broken, again.check.checked]).toEqual([[], 200]);
  });
});
