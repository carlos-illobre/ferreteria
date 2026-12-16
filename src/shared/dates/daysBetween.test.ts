// Cases of whole days between two ISO days (RF-CO-04 due days, RF-CO-06 late orders).
import { describe, expect, it } from "vitest";
import { daysBetween } from "./daysBetween";

describe("daysBetween", () => {
  it.each([
    { name: "RF-CO-04: due in some days", from: "2026-12-14", to: "2026-12-20", days: 6 },
    { name: "RF-CO-04: due today", from: "2026-12-14", to: "2026-12-14", days: 0 },
    { name: "RF-CO-04: already overdue is negative", from: "2026-12-14", to: "2026-11-30", days: -14 },
  ])("$name", ({ from, to, days }) => {
    expect(daysBetween(from, to)).toBe(days);
  });
});
