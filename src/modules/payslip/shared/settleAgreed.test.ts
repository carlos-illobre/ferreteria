// RF-RS-57 RF-RS-60: the pay agreed above the scale, month after month, from what is stored.
import { describe, expect, it } from "vitest";
import type { Month } from "./monthTypes";
import { requireSettled } from "../server/requireSettled";
import { calculate } from "./calculate";
import { factoryScale } from "./scaleContent";
import type { Contents } from "./settings";
import { december, pendingOf, recordWith, rowOf, settle, settleWith, totalsIn } from "./settledFixtures";
import type { PayrollRecord, SettingRow } from "./settledRows";

const pay: Contents["agreedPay"] = { as: "net", cents: 190_000_000 };
const agreed = rowOf("agreedPay", pay);
const onAccount = rowOf("agreedKind", { kind: "onAccount" });
const voluntary = (extra: number, of: Contents["agreedPay"] = pay): SettingRow =>
  rowOf("agreedKind", { kind: "voluntary", extra, pay: of } as Contents["agreedKind"]);
const extraIn = (record: PayrollRecord, month: Month = december): number =>
  Number(settle(record, month).agreed?.extra);
const raisedBy = (record: PayrollRecord, cents: number): PayrollRecord => {
  const basics = Object.fromEntries(
    Object.entries(factoryScale.basics).map(([id, all]) => [id, all.map((one) => one + cents)]),
  );
  return { ...record, scales: [...record.scales, { version: 2, content: { ...factoryScale, basics } }] };
};

describe("settleMonth: the pay agreed", () => {
  it("RF-RS-57: what it is has to be said, only when there is one", () => {
    expect(pendingOf(recordWith([agreed]))).toEqual(["agreedKind: missing"]);
    expect(pendingOf(recordWith([agreed, onAccount]))).toEqual([]);
  });

  it("RF-RS-57: on account, the net stays when the scale goes up, and the extra is less", () => {
    const record = recordWith([agreed, onAccount]);
    const raised = raisedBy(record, 5_000_000);
    for (const one of [record, raised]) {
      expect(totalsIn(one, "2027-02").net - 190_000_000).toBeOneOf([0, 1]);
    }
    expect(extraIn(raised, "2027-02")).toBeLessThan(extraIn(record, "2027-02") - 4_900_000);
  });

  it("RF-RS-57: voluntary, the extra is the one confirmed, whatever changes later or before (auditor G2, G5)", () => {
    const record = recordWith([agreed, voluntary(60_000_000)]);
    const fromJanuary = recordWith([
      ...[agreed, voluntary(60_000_000)],
      rowOf("category", "salesD", { from: "2027-01" }),
    ]);
    for (const one of [record, raisedBy(record, 10_000_000), fromJanuary]) {
      expect(extraIn(one, "2027-01")).toBe(60_000_000);
      expect(pendingOf(one, "2027-01")).toEqual([]);
    }
  });

  it("RF-RS-57: a voluntary extra is of the pay it was worked out for: with another one it is asked again", () => {
    const other = rowOf("agreedPay", { as: "net", cents: 195_000_000 }, { version: 2, from: "2027-01" });
    const record = recordWith([agreed, other, voluntary(60_000_000)]);
    expect(pendingOf(record)).toEqual([]);
    expect(pendingOf(record, "2027-01")).toEqual(["agreedKind: missing"]);
  });

  it("RF-RS-60: on account, a new year of seniority is paid on top, or taken in if the accountant says so", () => {
    const rows = [agreed, rowOf("seniorityFrom", "2022-02-01"), onAccount];
    const absorbing = [...rows, rowOf("choice.isSeniorityAbsorbed", true)];
    expect(totalsIn(recordWith(rows), "2027-02").net).toBeGreaterThan(190_000_000);
    expect(totalsIn(recordWith(absorbing), "2027-02").net - 190_000_000).toBeLessThanOrEqual(1);
  });

  it("RF-RS-57: less than the scale says so and pays the scale", () => {
    const less: Contents["agreedPay"] = { as: "net", cents: 1 };
    for (const kind of [onAccount, voluntary(0, less)]) {
      const record = recordWith([rowOf("agreedPay", less), kind]);
      expect(settle(record).agreed).toMatchObject({ isBelowScale: true, extra: 0 });
      expect(totalsIn(record)).toEqual(totalsIn(recordWith()));
    }
  });

  it("RF-RS-57 RF-RS-60: cash shortage and kilometres are paid on top, or inside it if the accountant says so (G4)", () => {
    const rows = [agreed, onAccount, rowOf("category", "cashierA"), rowOf("drivesFar", true)];
    const netWith = (record: PayrollRecord, cashShortage: number, driving: number): number =>
      requireSettled(settleWith(record, { amounts: { cashShortage, driving } })).reduce(
        (net, { kind, cents }) =>
          kind === "deduction" ? net - cents : kind === "employer" ? net : net + cents,
        0,
      );
    const onTop = recordWith(rows);
    expect(netWith(onTop, 0, 0) - 190_000_000).toBeLessThanOrEqual(1);
    expect(netWith(onTop, 3_969_506, 0)).toBe(netWith(onTop, 0, 0) + 3_969_506);
    expect(netWith(onTop, 0, 6_000_000)).toBeGreaterThan(netWith(onTop, 0, 0) + 5_000_000);
    const inside = recordWith([...rows, rowOf("choice.isTaskPayOnTop", false)]);
    expect(netWith(inside, 3_969_506, 6_000_000) - 190_000_000).toBeLessThanOrEqual(1);
    // What the month still lacks does not stop the extra from being known.
    expect(extraIn(onTop)).toBeGreaterThan(0);
    expect(calculate(settle(onTop).facts).missing).toEqual(["driving", "cashShortage"]);
  });
});
