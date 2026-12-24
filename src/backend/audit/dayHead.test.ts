// RF-AU-19 (CU-21): the list heads each day as the shop's calendar says it, and each entry shows its time.
import { describe, expect, it } from "vitest";
import { dayHead } from "./dayHead";

const now = new Date("2026-12-16T15:00:00.000Z");

describe("dayHead", () => {
  it.each([
    ["2026-12-16T12:58:00.000Z", "09:58", "Hoy"],
    ["2026-12-16T02:30:00.000Z", "23:30", "Ayer"],
    ["2026-12-09T13:00:00.000Z", "10:00", "Miércoles 9 de diciembre"],
    ["2025-03-05T13:02:00.000Z", "10:02", "Miércoles 5 de marzo de 2025"],
  ])("RF-AU-19: %s is %s under «%s»", (at, when, day) => {
    expect(dayHead(at, now)).toEqual({ when, day });
  });
});
