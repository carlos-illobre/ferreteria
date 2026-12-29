// RF-CC-03, RF-CC-05: a payment is never more than what is owed.
import { expect, it } from "vitest";
import { isMoreThanOwed } from "./isMoreThanOwed";

it.each([
  ["what is owed", 400, 400, false],
  ["what the screen says, rounded up from half a peso", 1001, 1000.5, false],
  ["cents over", 400.49, 400, false],
  ["half a peso over", 400.5, 400, true],
  ["what was owed before a purchase was voided", 1000, 400, true],
] as const)("RF-CC-03: %s", (...[, amount, owed, isMore]) => {
  expect(isMoreThanOwed(amount, owed)).toBe(isMore);
});
