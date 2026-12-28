// S4 SRV-15 (RF-AU-15, ADR-0050 §7): nothing is deleted on a day that does not follow the last one closely (a clock
// gone ahead, the app off for long), and a database without the days it ran (a restored copy) counts a waiting
// lowering's 7 days again, with its notice.
import { describe, expect, it } from "vitest";
import { ranEveryDay } from "@backend/app/daysRunFixtures";
import { noticesOf } from "@backend/app/noticesOf";
import { activityApp, entries, idsOf, run, task } from "./pruneFixtures";

describe("deleting the activity, when the days do not follow", () => {
  it("S4 SRV-15: a day that does not follow the last one closely (clock ahead, app off) deletes nothing", async () => {
    const app = await activityApp(entries);
    await app.db
      .insertInto("daily_run")
      .values({ day: "2026-12-16", started_at: "2026-12-16T15:00:00.000Z" })
      .execute();
    await task(app, "2037-12-16T15:00:00.000Z");
    expect(await idsOf(app)).toEqual(["old", "mid", "new"]);
  });

  it("S4 SRV-15: a clock that stays ahead deletes nothing the next days either, and back on time all is there", async () => {
    const app = await activityApp(entries);
    await ranEveryDay(app.db, "2026-12-16T15:00:00.000Z");
    for (const day of [16, 17, 18, 21, 28]) {
      const ahead = `2037-12-${day}T15:00:00.000Z`;
      await task(app, ahead);
      await app.db
        .insertInto("daily_run")
        .values({ day: ahead.slice(0, 10), started_at: ahead })
        .execute();
    }
    expect(await idsOf(app)).toEqual(["old", "mid", "new"]);
    await task(app, "2026-12-16T15:00:00.000Z");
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
});
