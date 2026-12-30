// S4 SRV-15 (RF-AU-15, ADR-0050 §7): nothing is deleted by a clock gone ahead, and a database without the days it ran (a restored copy) counts a waiting
// lowering's 7 days again, with its notice.
import { afterEach, describe, expect, it, vi } from "vitest";
import { knownClock, realTime } from "@backend/app/sureClockFixtures";
import { noticesOf } from "@backend/app/noticesOf";
import { activityApp, entries, idsOf, run, task } from "./pruneFixtures";

afterEach(() => vi.restoreAllMocks());

describe("deleting the activity, when the clock is not sure", () => {
  it("S4 SRV-15, RNF-33: a clock that stays ahead deletes nothing, not even after 29 days in use, and back on time all is there", async () => {
    const time = realTime();
    const app = await activityApp(entries);
    await knownClock(app.db, "2026-12-16T15:00:00.000Z");
    const dayMs = 24 * 60 * 60 * 1000;
    // Every day used, so the days run follow each other too.
    for (let day = 1; day <= 29; day += 1) {
      time.pass(24);
      const ahead = new Date(Date.parse("2037-01-01T15:00:00.000Z") + day * dayMs).toISOString();
      await task(app, ahead);
      await app.db
        .insertInto("daily_run")
        .values({ day: ahead.slice(0, 10), started_at: ahead })
        .execute();
    }
    expect(await idsOf(app)).toEqual(["old", "mid", "new"]);
    await task(app, "2027-01-14T15:00:00.000Z");
    expect(await idsOf(app)).toEqual(["old", "mid", "new"]);
  });

  it("RNF-33: an entry dated far ahead holds nothing back", async () => {
    const app = await activityApp([
      { id: "a", at: "2010-01-01T00:00:00.000Z" },
      { id: "ahead", at: "2056-01-01T00:00:00.000Z" },
      { id: "b", at: "2010-06-01T00:00:00.000Z" },
      { id: "young", at: "2026-06-01T00:00:00.000Z" },
    ]);
    await run(app, "2026-12-16T15:00:00.000Z");
    expect(await idsOf(app)).toEqual(["young"]);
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
      places: ["activity"],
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
});
