// Cases of moving an ISO day (RF-VE-05: paper sales up to 7 days back; CU-12: expected arrival).
import { describe, expect, it } from "vitest";
import { addDays } from "./addDays";

describe("addDays", () => {
  it.each([
    { name: "CU-12: some days forward", iso: "2026-12-11", days: 3, day: "2026-12-14" },
    { name: "RF-VE-05: 7 days back, into the month before", iso: "2026-12-03", days: -7, day: "2026-11-26" },
    { name: "CU-12: across the end of the year", iso: "2026-12-30", days: 3, day: "2027-01-02" },
  ])("$name", ({ iso, days, day }) => {
    expect(addDays(iso, days)).toBe(day);
  });
});
