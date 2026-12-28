// At start (RF-GE-07, ADR-0026 §2): the photos of readings abandoned more than 7 days ago are deleted, without
// notice; a photo read in the last 7 days stays.
import { describe, expect, it } from "vitest";
import { ranEveryDay } from "@backend/app/daysRunFixtures";
import { onStart } from "./onStart";
import { hashOf, testReading, webpPhoto } from "./testReading";

describe("onStart", () => {
  it("RF-GE-07 ADR-0026 §2: the photos abandoned more than 7 days ago are deleted; their record stays", async () => {
    const { read, db, filesDir, files, setNow } = await testReading();
    setNow("2026-12-16T15:00:00.000Z");
    await read(webpPhoto(1));
    setNow("2026-12-18T15:00:00.000Z");
    await read(webpPhoto(2));
    await ranEveryDay(db, "2026-12-24T15:00:00.000Z");
    await onStart({ db, filesDir, clock: () => new Date("2026-12-24T15:00:00.000Z") });
    expect(files()).toEqual([`${hashOf(webpPhoto(2))}.webp`]);
    expect(await db.selectFrom("ai_reading").select("id").execute()).toHaveLength(2);
  });

  it("RF-GE-07, S4 SRV-15: with the clock ahead none goes, that day nor the next ones", async () => {
    const { read, db, filesDir, files } = await testReading();
    await ranEveryDay(db, "2026-12-16T15:00:00.000Z");
    await read(webpPhoto(1));
    for (const day of ["2027-02-01", "2027-02-02", "2027-02-04"]) {
      const started_at = `${day}T15:00:00.000Z`;
      await onStart({ db, filesDir, clock: () => new Date(started_at) });
      await db.insertInto("daily_run").values({ day, started_at }).execute();
    }
    expect(files()).toHaveLength(1);
  });
});
