// CU-26: the four business days after a month ends to pay it (LCT art. 128).
import { expect, it } from "vitest";
import { isPayLate } from "./isPayLate";

it.each([
  ["2026-12-31", false],
  // January 2027 starts on a Friday, a holiday: the fourth business day is Thursday 7.
  ["2027-01-07", false],
  ["2027-01-08", true],
  ["2027-02-01", true],
])("CU-26: on %s, December's is late: %s", (today, isLate) => {
  expect(isPayLate("2026-12", today)).toBe(isLate);
});

it.each([
  // Holy week of 2026: Thursday 2 April (Malvinas) and Friday 3 (Good Friday): 1, 6, 7 and 8.
  ["2026-03", "2026-04-08", "2026-04-09"],
  // Carnival of 2025: Monday 3 and Tuesday 4 March: 5, 6, 7 and 10.
  ["2025-02", "2025-03-10", "2025-03-11"],
  // Friday 1 May 2026: 4, 5, 6 and 7.
  ["2026-04", "2026-05-07", "2026-05-08"],
  // No holiday in between: 1, 2, 3 and 6.
  ["2026-06", "2026-07-06", "2026-07-07"],
])("CU-26: the holidays do not count: of %s, %s is in time and %s is late", (month, last, late) => {
  expect([isPayLate(month, last), isPayLate(month, late)]).toEqual([false, true]);
});
