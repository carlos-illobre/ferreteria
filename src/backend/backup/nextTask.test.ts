// RF-CF-09, ADR-0048 §6: the backups' next task in the shop's hours, with the clock fixed, in Argentina's time
// (ADR-0023 §5).
import { describe, expect, it } from "vitest";
import { initialShopHours } from "@shared/shopHours/shopHours";
import { nextTask } from "./nextTask";
import { at, closed, expectNext, initial, type NextTaskCase } from "./nextTaskFixtures";

// 2026-12-14 is a Monday; 2026-12-19, a Saturday; 2026-12-20, a Sunday.
const cases: NextTaskCase[] = [
  {
    name: "RF-CF-09: from 9 to 17 with 2 hours, the first copy is at 11",
    now: "2026-12-14T09:30:00",
    copy: "2026-12-13T17:15:00",
    task: "frequent",
    expected: "2026-12-14T11:00:00",
  },
  {
    name: "RF-CF-09: after the one of 11, the one of 13",
    now: "2026-12-14T11:00:00",
    copy: "2026-12-14T11:00:00",
    task: "frequent",
    expected: "2026-12-14T13:00:00",
  },
  {
    name: "RF-CF-09: after the one of 15, the closing copy at 17:15 (17 is closed)",
    now: "2026-12-14T15:00:00",
    copy: "2026-12-14T15:00:00",
    task: "closing",
    expected: "2026-12-14T17:15:00",
  },
  {
    name: "RF-CF-18: after the closing copy, the restore test 60 minutes after the closing, on its day",
    now: "2026-12-14T17:15:00",
    copy: "2026-12-14T17:15:00",
    task: "test",
    expected: "2026-12-14T18:00:00",
  },
  {
    name: "RF-CF-18: with the test done, the next copy is the next day's at 11, the test a week later",
    now: "2026-12-14T18:00:00",
    copy: "2026-12-14T17:15:00",
    test: "2026-12-14T18:00:00",
    task: "frequent",
    expected: "2026-12-15T11:00:00",
  },
  {
    name: "RF-CF-09: a day closed all day still has its closing copy, at the latest closing plus the margin",
    now: "2026-12-19T10:00:00",
    copy: "2026-12-18T17:15:00",
    test: "2026-12-14T18:00:00",
    task: "closing",
    expected: "2026-12-19T17:15:00",
  },
  {
    name: "RF-CF-09: with no day open, the closing copy goes at the security time (23:00), every day",
    hours: closed,
    now: "2026-12-14T10:00:00",
    copy: "2026-12-13T23:00:00",
    test: "2026-12-14T00:00:00",
    task: "closing",
    expected: "2026-12-14T23:00:00",
  },
  {
    name: "RF-CF-09: with no day open and no closing copy, only the test is left, after the security time",
    hours: closed,
    settings: { backupClosingCopy: 0 },
    now: "2026-12-14T10:00:00",
    copy: "2026-12-13T23:00:00",
    test: "2026-12-14T00:00:00",
    task: "test",
    expected: "2026-12-21T00:00:00",
  },
  {
    name: "RF-CF-04: every 3 hours, from 9 to 17: at 12 and 15",
    settings: { backupEveryHours: 3 },
    now: "2026-12-14T12:00:00",
    copy: "2026-12-14T12:00:00",
    task: "frequent",
    expected: "2026-12-14T15:00:00",
  },
  {
    name: "RF-CF-04: every 8 hours, from 9 to 17: none in the hours, only the closing copy",
    settings: { backupEveryHours: 8 },
    now: "2026-12-14T09:00:00",
    copy: "2026-12-13T17:15:00",
    task: "closing",
    expected: "2026-12-14T17:15:00",
  },
  {
    name: "ADR-0048 §6: a frequent copy within the closing's margin is not made (16 with 60 minutes)",
    settings: { backupEveryHours: 1, backupClosingMinutes: 60 },
    now: "2026-12-14T15:00:00",
    copy: "2026-12-14T15:00:00",
    task: "closing",
    expected: "2026-12-14T18:00:00",
  },
  {
    name: "ADR-0048 §6: with the closing copy off, the one of 16 is made and there is no closing copy",
    settings: { backupEveryHours: 1, backupClosingMinutes: 60, backupClosingCopy: 0 },
    now: "2026-12-14T16:00:00",
    copy: "2026-12-14T16:00:00",
    test: "2026-12-14T18:00:00",
    task: "frequent",
    expected: "2026-12-15T10:00:00",
  },
  {
    name: "ADR-0048 §8: the test always after the closing copy, even with a margin longer than its minutes",
    settings: { backupClosingMinutes: 120, backupTestMinutes: 15 },
    now: "2026-12-14T19:00:00",
    copy: "2026-12-14T19:00:00",
    test: "2026-12-07T19:00:00",
    task: "test",
    expected: "2026-12-14T19:00:00",
  },
];

describe("the backups' next task (RF-CF-09)", () => {
  it.each(cases)("$name", expectNext);

  it("ADR-0023 §5: on a server in UTC, 01:00 UTC is still the evening before in Argentina", () => {
    const schedule = { hours: initialShopHours, settings: initial };
    const last = { copy: at("2026-12-14T17:15:00"), test: at("2026-12-14T18:00:00") };
    const next = nextTask(schedule, { now: new Date("2026-12-15T01:00:00Z"), last });
    expect(next).toEqual({ task: "frequent", at: new Date("2026-12-15T14:00:00Z") });
  });
});
