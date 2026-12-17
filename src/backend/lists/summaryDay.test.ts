// The day of the import summary (CU-04 step 5), on the shop's calendar (ADR-0023 §5).
import { describe, expect, it } from "vitest";
import { summaryDay } from "./summaryDay";

const now = new Date("2026-12-16T15:00:00.000Z");

describe("summaryDay", () => {
  it.each([
    ["CU-04 step 5: today", "2026-12-16", "hoy"],
    ["CU-04 step 5: yesterday", "2026-12-15", "ayer"],
    ["CU-04 step 5: before", "2026-12-04", "04/12"],
  ])("%s", (_, day, expected) => {
    expect(summaryDay(day, now)).toBe(expected);
  });
});
