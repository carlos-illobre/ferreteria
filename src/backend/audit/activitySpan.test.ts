// RF-AU-19 (S4 UI-13): «Hoy», «Ayer», «Últimos 7 días» and «Últimos 30 días» are counted by the server from its own
// business day in Buenos Aires: a page opened before midnight asks «Hoy» after it and gets the new day.
import { describe, expect, it } from "vitest";
import { activityApp, idsOf, pageOf } from "./activityFixtures";

describe("the quick spans", () => {
  it("S4 UI-13: each span from the server's today (Wednesday 16), whole days in Buenos Aires", async () => {
    // Sealed in the order they happened: the list is the newest first.
    const app = await activityApp([
      { id: "older", at: "2026-11-16T12:00:00.000Z" },
      { id: "monthAgo", at: "2026-11-17T03:00:00.000Z" },
      { id: "sevenDays", at: "2026-12-09T12:00:00.000Z" },
      { id: "sixDays", at: "2026-12-10T03:00:00.000Z" },
      { id: "lastNight", at: "2026-12-16T02:59:00.000Z" },
      { id: "early", at: "2026-12-16T03:00:00.000Z" },
      { id: "now", at: "2026-12-16T14:00:00.000Z" },
    ]);
    expect(idsOf(await pageOf(app, "?span=today"))).toEqual(["now", "early"]);
    expect(idsOf(await pageOf(app, "?span=yesterday"))).toEqual(["now", "early", "lastNight"]);
    expect(idsOf(await pageOf(app, "?span=week"))).toEqual(["now", "early", "lastNight", "sixDays"]);
    expect(idsOf(await pageOf(app, "?span=month"))).not.toContain("older");
    expect(idsOf(await pageOf(app, "?span=month"))).toContain("monthAgo");
    expect((await app.request("/api/audit/entries?span=decade")).status).toBe(400);
  });
});
