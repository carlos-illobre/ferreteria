// RF-CF-09, RF-CF-18, ADR-0048 §6: the backups' next task after the server was down, and the restore test's days,
// with the clock fixed, in Argentina's time (ADR-0023 §5).
import { describe, expect, it } from "vitest";
import { initialShopHours } from "@shared/shopHours/shopHours";
import { nextTask } from "./nextTask";
import { at, closed, expectNext, initial, type NextTaskCase } from "./nextTaskFixtures";

// 2026-12-14 is a Monday.
const cases: NextTaskCase[] = [
  {
    name: "RF-CF-09: the server down at 11: the copy is due at once when it comes back",
    now: "2026-12-14T12:30:00",
    copy: "2026-12-14T09:00:00",
    task: "frequent",
    expected: "2026-12-14T11:00:00",
  },
  {
    name: "RF-CF-09: down from 16 to noon the next day: one copy makes up, the closing one it missed",
    now: "2026-12-15T12:00:00",
    copy: "2026-12-14T16:00:00",
    test: "2026-12-14T18:00:00",
    task: "closing",
    expected: "2026-12-14T17:15:00",
  },
  {
    name: "RF-CF-09: down for months: a copy is due at once, from the last week's slots",
    now: "2026-12-14T10:00:00",
    copy: "2026-10-01T15:00:00",
    test: "2026-12-14T08:00:00",
    task: "closing",
    expected: "2026-12-06T17:15:00",
  },
  {
    name: "RF-CF-18: the test missed on Monday is due at once on Tuesday",
    now: "2026-12-15T10:00:00",
    copy: "2026-12-14T17:15:00",
    task: "test",
    expected: "2026-12-14T18:00:00",
  },
  {
    name: "RF-CF-18: every day, a test made up late leaves the next one at its own hour",
    hours: closed,
    settings: { backupTestEveryDays: 1, backupClosingCopy: 0 },
    now: "2026-12-15T10:00:00",
    copy: null,
    test: "2026-12-15T10:00:00",
    task: "test",
    expected: "2026-12-16T00:00:00",
  },
  {
    name: "RF-CF-09: the last copy dated ahead (a clock that was ahead and is back): the next slot from now, not a year later",
    now: "2026-12-14T12:00:00",
    copy: "2027-12-14T11:00:00",
    test: "2026-12-14T08:00:00",
    task: "frequent",
    expected: "2026-12-14T13:00:00",
  },
  {
    name: "RF-CF-18: the last test dated ahead: the next one from now",
    settings: { backupEveryHours: 8, backupClosingCopy: 0 },
    now: "2026-12-14T12:00:00",
    copy: "2026-12-14T11:00:00",
    test: "2027-12-14T18:00:00",
    task: "test",
    expected: "2026-12-14T18:00:00",
  },
  {
    name: "RF-CF-09: never copied nor tested: nothing is owed, the first slot from now",
    now: "2026-12-14T12:00:00",
    copy: null,
    test: null,
    task: "frequent",
    expected: "2026-12-14T13:00:00",
  },
];

describe("the backups' next task, with slots missed (RF-CF-09)", () => {
  it.each(cases)("$name", expectNext);

  it("RF-CF-09: a timer that started with the clock ahead, once back, owes from now what was never done", () => {
    const last = { copy: null, test: null };
    const moment = { now: at("2026-12-14T12:00:00"), last, since: at("2027-12-14T12:00:00") };
    expect(nextTask({ hours: initialShopHours, settings: initial }, moment)).toEqual({
      task: "frequent",
      at: at("2026-12-14T13:00:00"),
    });
  });
});
