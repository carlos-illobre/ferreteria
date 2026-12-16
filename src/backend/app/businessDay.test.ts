// The business day is Argentina's calendar day, whatever the server's zone (ADR-0023 §5).
import { describe, expect, it } from "vitest";
import { businessDay } from "./businessDay";

describe("businessDay", () => {
  it.each([
    ["2026-12-16T03:00:00.000Z", "2026-12-16", "00:00 in Argentina starts the day"],
    [
      "2026-12-17T02:59:59.999Z",
      "2026-12-16",
      "23:59 in Argentina is still the same day, though UTC moved on",
    ],
    ["2027-01-01T02:30:00.000Z", "2026-12-31", "a sale at 23:30 of 31 Dec belongs to the old year"],
  ])("ADR-0023 §5: %s is the business day %s (%s)", (instant, day) => {
    expect(businessDay(new Date(instant))).toBe(day);
  });
});
