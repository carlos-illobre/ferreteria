// Cases of the months «Cobrado por mes» shows (RF-CC-03).
import { expect, it } from "vitest";
import { lastSixMonths } from "./lastSixMonths";

it.each([
  ["within the year", "2026-12-16", ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"]],
  [
    "back across the new year",
    "2027-02-10",
    ["2026-09", "2026-10", "2026-11", "2026-12", "2027-01", "2027-02"],
  ],
])("RF-CC-03: the six months, %s", (_, today, months) => {
  expect(lastSixMonths(today)).toEqual(months);
});
