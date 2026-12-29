// RF-RS-57 RF-RS-60: the pay agreed above the scale, month after month, from what is stored.
import { describe, expect, it } from "vitest";
import type { Month } from "./monthTypes";
import { factoryScale } from "./scaleContent";
import { december, pendingOf, recordWith, rowOf, settle, totalsIn } from "./settledFixtures";
import type { PayrollRecord } from "./settledRows";

describe("settleMonth: the pay agreed", () => {
  const agreed = rowOf("agreedPay", { as: "net", cents: 190_000_000 });

  it("RF-RS-57: what it is has to be said, only when there is one", () => {
    expect(pendingOf(recordWith([agreed]))).toEqual(["agreedKind: missing"]);
    expect(pendingOf(recordWith([agreed, rowOf("agreedKind", "onAccount")]))).toEqual([]);
  });

  it("RF-RS-57: on account, the net stays when the scale goes up; voluntary, the extra does", () => {
    const [onAccount, voluntary] = (["onAccount", "voluntary"] as const).map((kind) =>
      recordWith([agreed, rowOf("agreedKind", kind)]),
    ) as [PayrollRecord, PayrollRecord];
    const extraIn = (record: PayrollRecord, month: Month): number =>
      Number(settle(record, month).agreed?.extra);
    // The same agreement with $ 50.000 more in every basic pay.
    const basics = Object.fromEntries(
      Object.entries(factoryScale.basics).map(([id, all]) => [id, all.map((cents) => cents + 5_000_000)]),
    );
    const raised = (record: PayrollRecord): PayrollRecord => ({
      ...{ ...record, scales: [...record.scales, { version: 2, content: { ...factoryScale, basics } }] },
    });
    for (const record of [onAccount, raised(onAccount)]) {
      expect(totalsIn(record, "2027-02").net - 190_000_000).toBeOneOf([0, 1]);
    }
    expect(extraIn(raised(onAccount), "2027-02")).toBeLessThan(extraIn(onAccount, "2027-02") - 4_900_000);
    expect(extraIn(voluntary, "2027-02")).toBe(extraIn(voluntary, december));
    expect(extraIn(voluntary, december)).toBe(extraIn(onAccount, december));
  });

  it("RF-RS-60: on account, a new year of seniority is paid on top, or taken in if the accountant says so", () => {
    const start = rowOf("seniorityFrom", "2022-02-01");
    const rows = [agreed, start, rowOf("agreedKind", "onAccount")];
    const absorbing = [...rows, rowOf("choice.isSeniorityAbsorbed", true)];
    expect(totalsIn(recordWith(rows), "2027-02").net).toBeGreaterThan(190_000_000);
    expect(totalsIn(recordWith(absorbing), "2027-02").net - 190_000_000).toBeLessThanOrEqual(1);
  });

  it("RF-RS-57: less than the scale says so and pays the scale", () => {
    const record = recordWith([
      rowOf("agreedPay", { as: "net", cents: 1 }),
      rowOf("agreedKind", "voluntary"),
    ]);
    expect(settle(record).agreed).toMatchObject({ isBelowScale: true, extra: 0 });
    expect(totalsIn(record)).toEqual(totalsIn(recordWith()));
  });
});
