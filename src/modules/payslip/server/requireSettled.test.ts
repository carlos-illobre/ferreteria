// RF-RS-04: the amounts asked every month, at the gate of approving.
import { describe, expect, it } from "vitest";
import type { MonthAmounts } from "../shared/settleMonth";
import { confirm, inDecember, payrollDb } from "./payrollFixtures";
import { requireSettled } from "./requireSettled";
import { settledMonthOf } from "./settledMonthOf";

describe("the amounts of the month", () => {
  it("RF-RS-04: a refusal names what to fill in, not what is worked out from it (auditor G2)", async () => {
    const db = await payrollDb({ isSettled: true });
    await confirm(db, ["agreedPay", { as: "net", cents: 180_000_000 }], { seen: 1 });
    await confirm(db, ["agreedKind", { kind: "onAccount" }]);
    await confirm(db, ["choice.isTaskPayOnTop", false], { seen: 1 });
    await confirm(db, ["collectsMoney", true], { seen: 1 });
    const settled = await settledMonthOf(db, "ana", inDecember);
    expect(() => requireSettled(settled)).toThrow("Still missing or not confirmed: cashShortage.");
  });

  it("RF-RS-04: only the three that are asked every month: nothing else gets in through them (auditor L1)", async () => {
    const db = await payrollDb({ isSettled: true });
    const amounts = { basic: 1, pensionRate: 0 } as unknown as MonthAmounts;
    const settled = await settledMonthOf(db, "ana", { ...inDecember, amounts });
    expect(requireSettled(settled)).toEqual(requireSettled(await settledMonthOf(db, "ana", inDecember)));
  });
});
