// RF-RS-20 RF-RS-22: the least and the greatest base are asked for only when they matter.
import { describe, expect, it } from "vitest";
import { calculate } from "./calculate";
import { december, pendingOf, recordWith, rowOf, settle } from "./settledFixtures";
import type { PayrollRecord, SettingRow } from "./settledRows";

describe("settleMonth: the bases", () => {
  it("RF-RS-22: the greatest base is asked for only near it, and confirmed only then", () => {
    const rich = rowOf("agreedPay", { as: "gross", cents: 600_000_000 });
    const record = recordWith(
      [rich, rowOf("agreedKind", { kind: "onAccount" }), rowOf("incomeTaxFrom", 9_000_000_000)],
      ["bases"],
    );
    expect(pendingOf(record)).toEqual(["bases: proposed"]);
    expect(pendingOf(record, "2027-01")).toEqual(["bases: missing"]);
    const january = rowOf(
      "bases",
      { least: 16_000_000, greatest: 510_000_000 },
      { from: "2027-01", until: "2027-01" },
    );
    expect(pendingOf({ ...record, rows: [...record.rows, january] }, "2027-01")).toEqual([]);
    expect(pendingOf(recordWith([], ["bases"]))).toEqual([]);
  });

  it("RF-RS-22: worked in part, near the greatest base in proportion to its days (auditor G1)", () => {
    const half = (choice: boolean): PayrollRecord => ({
      ...recordWith(
        [
          ...[
            rowOf("agreedPay", { as: "gross", cents: 650_000_000 }),
            rowOf("agreedKind", { kind: "onAccount" }),
          ],
          ...[rowOf("incomeTaxFrom", 9_000_000_000), rowOf("choice.isCapByDays", choice)],
        ],
        ["bases"],
      ),
      employee: { startedOn: "2026-12-16", leftOn: null },
    });
    expect(pendingOf(half(true))).toEqual(["bases: proposed"]);
    expect(pendingOf(half(false))).toEqual([]);
  });

  it("RF-RS-22: part time, near the least base, also what the business pays", () => {
    const few = recordWith([rowOf("hours", { hours: 5.5, fullWeek: 48 })], ["bases"]);
    expect(pendingOf(few)).toEqual(["bases: proposed"]);
  });

  it("RF-RS-20: a base written again for the same month takes the place of the one before", () => {
    const [first, second] = [500_000_000, 100_000_000].map((greatest, at) =>
      rowOf("bases", { least: 16_000_000, greatest }, { until: december, version: at + 1 }),
    ) as [SettingRow, SettingRow];
    const pensionOn = (rows: SettingRow[]): number | undefined =>
      calculate(settle(recordWith(rows)).facts).lines?.find(({ id }) => id === "pension")?.base;
    expect(pensionOn([first])).toBe(150_501_601);
    expect([pensionOn([first, second]), pensionOn([second, first])]).toEqual([100_000_000, 100_000_000]);
  });
});
