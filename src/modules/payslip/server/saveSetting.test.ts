// RF-RS-20 to RF-RS-22 RF-RS-60 to RF-RS-63: the accountant confirms or changes each datum; what is already issued never moves.
import { describe, expect, it } from "vitest";
import { calculate } from "../shared/calculate";
import type { MonthNews } from "../shared/monthTypes";
import type { AskedMonth, MonthAmounts } from "../shared/settleMonth";
import type { Contents, SettingId } from "../shared/settings";
import { settledMonthOf } from "./settledMonthOf";
import { listPending } from "./listPending";
import { confirm, inWrite, payrollDb, refusal } from "./payrollFixtures";
import { requireSettled } from "./requireSettled";
import { saveSetting } from "./saveSetting";

const news: MonthNews = {
  ...{ absences: 0, extraMinutes50: 0, extraMinutes100: 0, minutesAboveDay: 0, holidays: 0, holidaysOff: 0 },
};
const inDecember = { month: "2026-12", news };

describe("what the accountant fills in", () => {
  it("RF-RS-60: confirmed once, it is stored, and the month can be approved", async () => {
    const db = await payrollDb({ isSettled: true });
    const settled = await settledMonthOf(db, "ana", inDecember);
    expect(settled.pending).toEqual([]);
    expect(requireSettled(settled)).toEqual(calculate(settled.facts).lines);
    expect(await listPending(db, "2026-12")).toEqual([]);
  });

  it("RF-RS-62: with a single choice not confirmed nothing can be approved", async () => {
    const db = await payrollDb({ isSettled: true });
    await db.deleteFrom("payslip_setting").where("setting", "=", "choice.holidayOff").execute();
    const settled = await settledMonthOf(db, "ana", inDecember);
    expect(calculate(settled.facts).lines).not.toBeNull();
    expect(await refusal(Promise.resolve().then(() => requireSettled(settled)))).toBe("409 payslip_pending");
  });

  it.each<[string, string, { more?: Partial<AskedMonth>; changes?: [SettingId, unknown][] }]>([
    ["an amount of the month nobody wrote", "payslip_pending", { changes: [["collectsMoney", true]] }],
    ["the income tax nobody wrote", "payslip_pending", { changes: [["incomeTaxFrom", 1]] }],
    ["more absences than days", "payslip_impossible", { more: { news: { ...news, absences: 31 } } }],
    ["a net below zero", "payslip_net_below_zero", { changes: [["hours", { hours: 2, fullWeek: 48 }]] }],
  ])(
    "RF-RS-04 RF-RS-65: with everything confirmed, %s stops it too",
    async (_, code, { more, changes = [] }) => {
      const db = await payrollDb({ isSettled: true });
      for (const [setting, content] of changes) {
        await confirm(db, [setting, content as Contents[SettingId]], { seen: 1 });
      }
      const settled = await settledMonthOf(db, "ana", { ...inDecember, ...more });
      expect(settled.pending).toEqual([]);
      expect(await refusal(Promise.resolve().then(() => requireSettled(settled)))).toBe(`409 ${code}`);
    },
  );

  it("RF-RS-61: says what is missing, whose it is, and once for each owner", async () => {
    const db = await payrollDb();
    const pending = await listPending(db, "2026-12");
    expect(pending).toContainEqual({
      ownerId: "ana",
      setting: "category",
      state: "proposed",
      content: "salesB",
    });
    expect(pending).toContainEqual({ ownerId: "shop", setting: "workRisk", state: "missing", content: null });
    expect(pending.filter(({ setting }) => setting === "scale")).toHaveLength(1);
    await confirm(db, ["category", "salesC"]);
    expect((await listPending(db, "2026-12")).map(({ setting }) => setting)).not.toContain("category");
  });

  it("RF-RS-11 RF-RS-61: asks for nothing of whoever had left", async () => {
    const db = await payrollDb();
    await db.updateTable("payslip_employee").set({ left_on: "2026-11-30" }).execute();
    expect(await listPending(db, "2026-12")).toEqual([]);
  });

  it("RF-RS-20: what is confirmed as proposed keeps its source and its end; what is changed, what was said", async () => {
    const db = await payrollDb();
    await confirm(db, ["lifeInsurance", 42462]);
    await confirm(db, ["agreementLife", 640000], { until: "2027-06" });
    await confirm(db, ["bases", { least: 16_000_000, greatest: 510_000_000 }], { from: "2027-01" });
    await confirm(db, ["dues", { unionRate: 200, federationRate: 0 }]);
    const rows = await db
      .selectFrom("payslip_setting")
      .select(["setting", "until_month", "source"])
      .execute();
    expect(rows).toEqual([
      { setting: "lifeInsurance", until_month: "2027-02", source: expect.stringContaining("http") as string },
      { setting: "agreementLife", until_month: "2027-06", source: "" },
      { setting: "bases", until_month: "2027-01", source: "" },
      { setting: "dues", until_month: null, source: "" },
    ]);
  });
});

describe("a change", () => {
  it("RF-RS-63: is one more row: who wrote each, and when, stays", async () => {
    const db = await payrollDb();
    expect(await confirm(db, ["category", "salesB"])).toBe(1);
    expect(await confirm(db, ["category", "salesC"], { from: "2027-02", seen: 1 })).toBe(2);
    const rows = await db.selectFrom("payslip_setting").selectAll().execute();
    expect(rows.map(({ content, from_month: from, saved_by: by }) => [content, from, by])).toEqual([
      ['"salesB"', "2026-12", "user-ana"],
      ['"salesC"', "2027-02", "user-ana"],
    ]);
  });

  it("RF-RS-63: does not reach a month already issued", async () => {
    const db = await payrollDb();
    const openFrom = "2027-02";
    expect(await refusal(confirm(db, ["category", "salesC"], { from: "2027-01", openFrom }))).toBe(
      "409 payslip_month_issued",
    );
    expect(await confirm(db, ["category", "salesC"], { from: "2027-02", openFrom })).toBe(1);
  });

  it("RF-RS-60: of two people at once, the second one looks again", async () => {
    const db = await payrollDb();
    const both = await Promise.allSettled([confirm(db, ["payroll", 3]), confirm(db, ["payroll", 4])]);
    expect(both.map(({ status }) => status)).toEqual(["fulfilled", "rejected"]);
    expect(await refusal(confirm(db, ["payroll", 5]))).toBe("409 payslip_changed");
    expect(await confirm(db, ["payroll", 5], { seen: 1 })).toBe(2);
  });

  it("RNF-30: refuses what the datum does not take, a month that is not one, and an owner that is not its own", async () => {
    const db = await payrollDb();
    const wrong = "salesZ" as unknown as Contents["category"];
    expect(await refusal(confirm(db, ["category", wrong]))).toBe("400 payslip_invalid_value");
    expect(await refusal(confirm(db, ["category", "salesB"], { from: "2026-13" }))).toBe(
      "400 payslip_invalid_value",
    );
    expect(await refusal(confirm(db, ["agreementLife", 1], { until: "2026-11" }))).toBe(
      "400 payslip_invalid_value",
    );
    const save = (ownerId: string, setting: string): Promise<number> =>
      inWrite(db, (write) =>
        saveSetting(
          write,
          { ownerId, setting: setting as SettingId, from: "2026-12", seen: null, content: 1 },
          { openFrom: null },
        ),
      );
    expect(await refusal(save("ana", "payroll"))).toBe("404 payslip_not_found");
    expect(await refusal(save("shop", "constructor"))).toBe("400 payslip_invalid_value");
    expect(await refusal(settledMonthOf(db, "nobody", inDecember))).toBe("404 payslip_not_found");
  });
});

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
