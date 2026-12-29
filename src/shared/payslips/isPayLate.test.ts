// CU-26: the four business days after a month ends to pay it (LCT art. 128).
import { expect, it } from "vitest";
import { isPayLate } from "./isPayLate";

it.each([
  ["2026-12-31", false],
  // January 2027 starts on a Friday: the fourth business day is Wednesday 6.
  ["2027-01-06", false],
  ["2027-01-07", true],
  ["2027-02-01", true],
])("CU-26: on %s, December's is late: %s", (today, isLate) => {
  expect(isPayLate("2026-12", today)).toBe(isLate);
});
