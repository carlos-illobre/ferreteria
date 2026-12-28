// S4 SRV-15: what is deleted by age waits until the days run vouch for the clock: gone ahead, it stays ahead for
// more than a day, and each of those days follows the one before.
import { describe, expect, it } from "vitest";
import { businessDay } from "./businessDay";
import { daysFollow } from "./daysFollow";
import { ranEveryDay } from "./daysRunFixtures";
import { testApp, type TestApp } from "./testApp";

const dayMs = 24 * 60 * 60 * 1000;
const now = "2026-12-16T15:00:00.000Z";
const daysAfter = (days: number, from = now): string =>
  new Date(Date.parse(from) + days * dayMs).toISOString();
const tenYears = 3650;

const says = (app: TestApp, at: string, keptDays: number) => daysFollow(app.db, new Date(at), keptDays);
const ran = (app: TestApp, at: string) =>
  app.db
    .insertInto("daily_run")
    .values({ day: businessDay(new Date(at)), started_at: at })
    .execute();

describe("whether the days follow", () => {
  it("used every day for a month: close; without any day before: first", async () => {
    const app = await testApp();
    expect(await says(app, now, tenYears)).toBe("first");
    await ranEveryDay(app.db, now, 30);
    expect(await says(app, now, tenYears)).toBe("close");
  });

  it("the shop closed some days, within a week, does not count as a jump", async () => {
    const app = await testApp();
    for (const days of [-34, -28, -21, -14, -7]) await ran(app, daysAfter(days));
    expect(await says(app, now, tenYears)).toBe("close");
  });

  it.each([
    ["years", tenYears, 30],
    ["a week", 7, 7],
    ["a day", 1, 1],
  ])(
    "the clock gone ahead and staying there: what is kept %s is not deleted the days that follow",
    async (_, kept, waits) => {
      const app = await testApp();
      await ranEveryDay(app.db, now);
      const ahead = daysAfter(tenYears);
      for (let day = 0; day < waits; day += 1) {
        expect(await says(app, daysAfter(day, ahead), kept)).toBe("far");
        await ran(app, daysAfter(day, ahead));
      }
      expect(await says(app, daysAfter(waits, ahead), kept)).toBe("close");
      // Back on time, the days ahead say nothing.
      expect(await says(app, now, kept)).toBe("close");
    },
  );

  it("a short jump holds back what is kept little", async () => {
    const app = await testApp();
    await ranEveryDay(app.db, now);
    expect(await says(app, daysAfter(1), 1)).toBe("far");
    expect(await says(app, daysAfter(3), 7)).toBe("far");
  });
});
