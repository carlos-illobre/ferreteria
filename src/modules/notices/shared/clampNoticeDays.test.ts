// The days a notice shows (ADR-0047 §9, ADR-0056 §7): 7 when nothing is stored, else the stored value between 1 and
// 60.
import { describe, expect, it } from "vitest";
import { clampNoticeDays } from "./clampNoticeDays";
import { noticeDayBounds } from "./noticeDayBounds";

describe("clampNoticeDays", () => {
  it.each([
    ["nothing stored", undefined, 7],
    ["0", 0, 1],
    ["2", 2, 2],
    ["365", 365, 60],
  ])("ADR-0047 §9: with %s stored (%s), shows %s days", (_, stored, days) => {
    expect(clampNoticeDays(stored, noticeDayBounds)).toBe(days);
  });
});
