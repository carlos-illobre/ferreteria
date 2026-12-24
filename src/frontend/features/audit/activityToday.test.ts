// RF-AU-19 (S4 UI-13): the last day «Entre dos fechas» offers is today, also when the screen was opened yesterday: the
// shop's day of now in Buenos Aires, never before the day the server said.
import { describe, expect, it } from "vitest";
import { activityToday } from "./activityToday";

describe("activityToday", () => {
  it("S4 UI-13: after midnight in Buenos Aires, the new day; a device behind, the server's", () => {
    expect(activityToday("2026-12-11", new Date("2026-12-12T03:05:00.000Z"))).toBe("2026-12-12");
    expect(activityToday("2026-12-11", new Date("2026-12-12T02:55:00.000Z"))).toBe("2026-12-11");
    expect(activityToday("2026-12-11", new Date("2026-12-01T12:00:00.000Z"))).toBe("2026-12-11");
  });
});
