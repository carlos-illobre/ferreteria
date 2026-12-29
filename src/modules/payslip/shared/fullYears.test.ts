// RF-RS-14: CCT 130/75 art. 33: a year counts from the first day of the month it is completed in.
import { describe, expect, it } from "vitest";
import { fullYears } from "./fullYears";

describe("fullYears", () => {
  it.each([
    ["2021-12-31", "2026-12", 5],
    ["2021-12-01", "2026-12", 5],
    ["2022-01-01", "2026-12", 4],
    ["2026-12-15", "2026-12", 0],
    ["2016-08-01", "2026-07", 9],
    ["2016-08-01", "2026-08", 10],
    ["2027-01-01", "2026-12", 0],
  ])("RF-RS-14: since %s, in %s: %d", (since, month, years) => {
    expect(fullYears(since, month)).toBe(years);
  });
});
