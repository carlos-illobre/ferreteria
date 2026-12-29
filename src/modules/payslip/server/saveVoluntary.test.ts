// RF-RS-57 RF-RS-62: a voluntary extra is confirmed once and for good, so the server works it out again before storing it (auditor N2).
import { describe, expect, it } from "vitest";
import { noNews } from "../shared/settledFixtures";
import type { Contents } from "../shared/settings";
import { confirm, payrollDb, refusal } from "./payrollFixtures";
import { settledMonthOf } from "./settledMonthOf";

const pay = { as: "gross", cents: 300_000_000 } as const;
type Db = Awaited<ReturnType<typeof payrollDb>>;

const inHand = { as: "net", cents: 230_000_000 } as const;

const agreedDb = async (of: Contents["agreedPay"] = pay): Promise<Db> => {
  const db = await payrollDb({ isSettled: true });
  await confirm(db, ["agreedPay", of], { seen: 1 });
  return db;
};
const extraOf = async (db: Db, month = "2026-12"): Promise<number> =>
  Number((await settledMonthOf(db, "ana", { month, news: noNews })).agreed?.extra);
const voluntary = (extra: number, of: Contents["agreedPay"] = pay): Contents["agreedKind"] => ({
  ...{ kind: "voluntary", extra, pay: of },
});

describe("a voluntary extra", () => {
  it("RF-RS-57: is the one that reaches the pay agreed; any other, or for another pay, is refused", async () => {
    const db = await agreedDb();
    const extra = await extraOf(db);
    const wrong = [0, extra - 1, extra + 1].map((one) => voluntary(one));
    for (const content of [...wrong, voluntary(extra, { ...pay, cents: 1 })]) {
      expect(await refusal(confirm(db, ["agreedKind", content]))).toBe("409 payslip_changed");
    }
    expect(await confirm(db, ["agreedKind", voluntary(extra)])).toBe(1);
  });

  it("RF-RS-57: from a later month, with that month's scale; once stored nothing moves it", async () => {
    const db = await agreedDb(inHand);
    const [december, february] = [await extraOf(db), await extraOf(db, "2027-02")];
    expect(february).not.toBe(december);
    const from = "2027-02";
    expect(await refusal(confirm(db, ["agreedKind", voluntary(december, inHand)], { from }))).toBe(
      "409 payslip_changed",
    );
    await confirm(db, ["agreedKind", voluntary(february, inHand)], { from });
    expect(await extraOf(db, "2027-04")).toBe(february);
  });

  it("RF-RS-62: what it depends on is confirmed first; what it does not, may wait", async () => {
    const needed = ["category", "hours", "seniorityFrom", "dues", "law", "choice.attendanceCountsAgreed"];
    for (const setting of needed) {
      const db = await agreedDb();
      const extra = await extraOf(db);
      await db.deleteFrom("payslip_setting").where("setting", "=", setting).execute();
      expect(await refusal(confirm(db, ["agreedKind", voluntary(extra)]))).toBe("409 payslip_pending");
    }
    const db = await agreedDb();
    const extra = await extraOf(db);
    await db.deleteFrom("payslip_setting").where("setting", "in", ["workRisk", "healthInsurer"]).execute();
    expect(await confirm(db, ["agreedKind", voluntary(extra)])).toBe(1);
    await db.deleteFrom("payslip_scale").execute();
    expect(await refusal(confirm(db, ["agreedKind", voluntary(extra)], { seen: 1 }))).toBe(
      "409 payslip_pending",
    );
  });

  it.each([
    ["collectsMoney", "cashShortage"],
    ["drivesFar", "driving"],
  ] as const)(
    "RF-RS-57 RF-RS-62: with «%s» it is named if not answered, and the amount of the month is not in the way (auditor N5)",
    async (task, amount) => {
      const db = await agreedDb();
      await confirm(db, [task, true], { seen: 1 });
      await confirm(db, ["choice.isTaskPayOnTop", false], { seen: 1 });
      const asked = { month: "2026-12", news: noNews, amounts: { [amount]: 0 } };
      const extra = Number((await settledMonthOf(db, "ana", asked)).agreed?.extra);
      expect(extra).toBeGreaterThan(0);
      expect(await refusal(confirm(db, ["agreedKind", voluntary(extra + 1)]))).toBe("409 payslip_changed");
      expect(await confirm(db, ["agreedKind", voluntary(extra)])).toBe(1);
      await db.deleteFrom("payslip_setting").where("setting", "=", task).execute();
      expect(await refusal(confirm(db, ["agreedKind", voluntary(extra)], { seen: 1 }))).toBe(
        "409 payslip_pending",
      );
    },
  );

  it("RF-RS-57: on account there is nothing to check; less than the scale is an extra of zero; without a pay, none", async () => {
    const db = await agreedDb();
    expect(await confirm(db, ["agreedKind", { kind: "onAccount" }])).toBe(1);
    const less = { as: "gross", cents: 1 } as const;
    await confirm(db, ["agreedPay", less], { seen: 2 });
    expect(await confirm(db, ["agreedKind", voluntary(0, less)], { seen: 1 })).toBe(2);
    await confirm(db, ["agreedPay", { as: "none" }], { seen: 3 });
    const none = confirm(db, ["agreedKind", voluntary(0, { as: "none" })], { seen: 2 });
    expect(await refusal(none)).toBe("409 payslip_changed");
  });
});
