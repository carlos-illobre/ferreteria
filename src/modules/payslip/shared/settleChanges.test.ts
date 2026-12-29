// RF-RS-10 RF-RS-20 RF-RS-22 RF-RS-60 RF-RS-63: each value in its months, and what a change makes ask again.
import { describe, expect, it } from "vitest";
import { calculate } from "./calculate";
import type { Month } from "./monthTypes";
import { factoryScale } from "./scaleContent";
import { allRows, december, pendingOf, recordWith, rowOf, settle, totalsIn } from "./settledFixtures";
import type { PayrollRecord, SettingRow } from "./settledRows";

describe("settleMonth: each value in its months", () => {
  it("RF-RS-63: a change counts from its month on, and the months before keep theirs", () => {
    const [first] = allRows.filter(({ setting }) => setting === "category");
    const record = recordWith([
      { ...rowOf("category", "salesB"), ...first },
      rowOf("category", "salesC", { version: 2, from: "2027-02" }),
    ]);
    const basicIn = (month: Month): number | undefined =>
      calculate(settle(record, month).facts).lines?.find(({ id }) => id === "basic")?.cents;
    expect([december, "2027-01", "2027-02"].map(basicIn)).toEqual([132309100, 134309100, 137206100]);
  });

  it("RF-RS-20: a new scale counts in the months it has, and the old one in its own", () => {
    const months = 3;
    const raised = Object.fromEntries(
      Object.entries(factoryScale.basics).map(([id, basics]) => [
        id,
        basics.slice(0, months).map(() => 200_000_000),
      ]),
    );
    const content = {
      ...{ ...factoryScale, name: "Acuerdo inventado", from: "2027-06", basics: raised },
      ...{ raise: [0, 0, 0], recovery: [0, 0, 0], windows: [1, 1, 1] },
    };
    const record = { ...recordWith(), scales: [...recordWith().scales, { version: 2, content }] };
    expect(totalsIn(record).net).toBe(totalsIn(recordWith()).net);
    expect(pendingOf(record, "2027-07")).not.toContain("scale: missing");
    expect(settle(record, "2027-07").facts.values.basic).toContainEqual(
      expect.objectContaining({ from: "2027-07", value: 200_000_000, source: factoryScale.source }),
    );
  });

  it("RF-RS-22: when a newer scale ends, the older one does not come back: it is missing (auditor G3)", () => {
    const cut = (all: readonly number[]): number[] => all.slice(1, 3);
    const content = {
      ...{ ...factoryScale, name: "Acuerdo inventado", from: "2027-01" },
      basics: Object.fromEntries(Object.entries(factoryScale.basics).map(([id, all]) => [id, cut(all)])),
      ...{
        raise: cut(factoryScale.raise),
        recovery: cut(factoryScale.recovery),
        windows: cut(factoryScale.windows),
      },
    };
    const both = { ...recordWith(), scales: [...recordWith().scales, { version: 2, content }] };
    expect([december, "2027-02"].map((month) => pendingOf(both, month))).toEqual([[], []]);
    expect(pendingOf(both, "2027-03")).toContain("scale: missing");
    // Nor does the one of the application.
    expect(pendingOf({ ...both, scales: [{ version: 2, content }] }, "2027-03")).toContain("scale: missing");
  });

  it("RF-RS-63: a change for a later month stays when an earlier one is written after it (auditor G6)", () => {
    const record = recordWith([
      ...[rowOf("category", "salesB"), rowOf("category", "salesD", { version: 2, from: "2027-02" })],
      rowOf("category", "salesA", { version: 3, from: "2027-01" }),
    ]);
    const basicIn = (month: Month): number | undefined =>
      calculate(settle(record, month).facts).lines?.find(({ id }) => id === "basic")?.cents;
    // Vendedor B, A and D, each with its month's basic pay.
    expect([december, "2027-01", "2027-02"].map(basicIn)).toEqual([132309100, 131616500, 139180400]);
  });

  it("RF-RS-60: the split of the contributions is of the certificate it was confirmed with (auditor L2)", () => {
    const lost = rowOf("certificate", false, { version: 2, from: "2027-02" });
    const [had] = allRows.filter(({ setting }) => setting === "certificate");
    const record = recordWith([had as SettingRow, lost]);
    expect(pendingOf(record, "2027-01")).toEqual([]);
    expect(pendingOf(record, "2027-02")).toEqual(["contributions: proposed"]);
  });

  it("RF-RS-10: the health insurer is asked; without its name the receipt says only «Obra social»", () => {
    const nameIn = (record: PayrollRecord): string | undefined =>
      calculate(settle(record).facts).lines?.find(({ id }) => id === "health")?.name;
    expect(nameIn(recordWith([rowOf("healthInsurer", "OSECAC")]))).toBe("Obra social (OSECAC)");
    expect(nameIn(recordWith([rowOf("healthInsurer", null)]))).toBe("Obra social");
    expect(pendingOf(recordWith([rowOf("healthInsurer", null)]))).toEqual([]);
    expect(nameIn(recordWith([], ["healthInsurer"]))).toBe("Obra social");
    expect(pendingOf(recordWith([], ["healthInsurer"]))).toEqual(["healthInsurer: missing"]);
  });
});
