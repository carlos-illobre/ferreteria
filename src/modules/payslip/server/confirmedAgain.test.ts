// RF-RS-57 RF-RS-60 ADR-0061 §3 (S14 CTA-2, CTA-3): a datum confirmed for something that changed is asked again.
import { describe, expect, it } from "vitest";
import type { Kysely } from "kysely";
import { noBonus, noNews } from "../shared/settledFixtures";
import { confirm, employee, inWrite, payrollDb, refusal, requireMail } from "./payrollFixtures";
import { listPending } from "./listPending";
import { saveEmployee } from "./saveEmployee";
import { settledMonthOf } from "./settledMonthOf";
import type { PayslipTables } from "./tables";

type Db = Kysely<PayslipTables>;
const settled = (): Promise<Db> => payrollDb({ isSettled: true });
const pendingOf = async (db: Db, month = "2026-12"): Promise<[string, unknown][]> =>
  (await settledMonthOf(db, "ana", { month, news: noNews, amounts: noBonus })).pending
    .filter(({ setting }) => !["bases", "lifeInsurance"].includes(setting))
    .map(({ setting, content }) => [setting, content]);
interface Changes {
  seen?: number | null;
  openFrom?: string | null;
  startedOn?: string;
  leftOn?: string;
  file?: string;
}
const save = (db: Db, id: string, { seen = null, openFrom = null, ...changes }: Changes): Promise<number> =>
  inWrite(db, (write) =>
    saveEmployee(write, { id, seen, data: { ...employee, ...changes } }, { openFrom, requireMail }),
  );
const bruno = { taxId: "20-00000002-8", name: "Ejemplo, Bruno", email: null };

describe("«Antigüedad desde»", () => {
  it("CTA-2 RF-RS-60: correcting the day they started proposes the new one, and asks to confirm it", async () => {
    const db = await settled();
    expect(await pendingOf(db)).toEqual([]);
    await save(db, "ana", { seen: 1, startedOn: "2016-12-01" });
    expect(await pendingOf(db)).toEqual([["seniorityFrom", "2016-12-01"]]);
    await confirm(db, ["seniorityFrom", "2016-12-01"], { seen: 1 });
    expect(await pendingOf(db)).toEqual([]);
    // Something else of the person asks nothing.
    await save(db, "ana", { seen: 2, startedOn: "2016-12-01", file: "009" });
    expect(await pendingOf(db)).toEqual([]);
  });

  it("CTA-2: one confirmed before this was kept stays confirmed", async () => {
    const db = await settled();
    await db.updateTable("payslip_setting").set({ basis: null }).execute();
    await save(db, "ana", { seen: 1, startedOn: "2016-12-01" });
    expect(await pendingOf(db)).toEqual([]);
  });
});

describe("a voluntary extra", () => {
  const pay = { as: "gross", cents: 300_000_000 } as const;
  const withVoluntary = async (): Promise<Db> => {
    const db = await settled();
    await confirm(db, ["agreedPay", pay], { seen: 1 });
    const { agreed } = await settledMonthOf(db, "ana", { month: "2026-12", news: noNews });
    await confirm(db, ["agreedKind", { kind: "voluntary", extra: Number(agreed?.extra), pay }]);
    expect(await pendingOf(db)).toEqual([]);
    return db;
  };

  it("CTA-2 RF-RS-57: corrected what it was worked out for, it is asked again: it would not reach the pay agreed", async () => {
    const db = await withVoluntary();
    await confirm(db, ["category", "salesD"], { seen: 1 });
    expect(await pendingOf(db)).toEqual([["agreedKind", null]]);
    const other = await withVoluntary();
    await save(other, "ana", { seen: 1, startedOn: "2016-12-01" });
    expect((await pendingOf(other)).map(([setting]) => setting)).toEqual(["seniorityFrom", "agreedKind"]);
  });

  it("RF-RS-57: a change from a later month leaves it as it is", async () => {
    const db = await withVoluntary();
    await confirm(db, ["category", "salesD"], { seen: 1, from: "2027-01" });
    expect(await pendingOf(db, "2027-01")).toEqual([]);
  });
});

describe("«Cuántas personas emplea»", () => {
  it("CTA-3: somebody who comes, or leaves, brings it back with the number as it would be", async () => {
    const db = await settled();
    await confirm(db, ["payroll", 7], { seen: 1 });
    await save(db, "bruno", { ...bruno, startedOn: "2027-01-10" });
    expect(await pendingOf(db)).toEqual([]);
    expect(await pendingOf(db, "2027-01")).toEqual([["payroll", 8]]);
    await confirm(db, ["payroll", 8], { seen: 2, from: "2027-01" });
    expect(await pendingOf(db, "2027-01")).toEqual([]);
    await save(db, "bruno", { ...bruno, seen: 1, startedOn: "2027-01-10", leftOn: "2027-02-15" });
    expect(await pendingOf(db, "2027-02")).toEqual([]);
    expect(await pendingOf(db, "2027-03")).toEqual([["payroll", 7]]);
    const [row] = (await listPending(db, { month: "2027-03", today: "2027-03" })).filter(
      ({ setting }) => setting === "payroll",
    );
    expect(row).toMatchObject({ ownerId: "shop", state: "proposed", content: 7, version: 3 });
  });

  it("CTA-3 RF-RS-12: never of a month with a receipt issued: nobody could answer it", async () => {
    const db = await settled();
    await inWrite(db, async ({ db: trx }) => {
      const blank = { news: "{}", amounts: "{}", corrections: "{}", worked: "{}", replaces_id: null };
      const none = {
        ...{ approved_at: null, approved_by: null, issued_on: null, issued_at: null, issued_by: null },
        ...{ sheet: null, logo: null, pdf: null, signed_on: null, voided_at: null, voided_by: null },
        ...{ void_reason: null, voided_pdf: null, version: 1, updated_at: "", updated_by: "" },
      };
      const receipt = { id: "r1", employee_id: "ana", business_id: "shop", month: "2026-12", number: 1 };
      await trx
        .insertInto("payslip_receipt")
        .values({ ...receipt, ...blank, ...none, kind: "monthly", status: "issued" })
        .execute();
    });
    await save(db, "bruno", { ...bruno, startedOn: "2026-12-10" });
    expect(await pendingOf(db)).toEqual([]);
    expect(await pendingOf(db, "2027-01")).toEqual([["payroll", 2]]);
  });
});

it("UI-1 RF-RS-12: a closed month says which was the last one issued", async () => {
  const db = await settled();
  const late = confirm(db, ["category", "salesD"], { seen: 1, openFrom: "2027-01" });
  await expect(late).rejects.toThrow("up to 2026-12");
  expect(await refusal(save(db, "ana", { seen: 1, startedOn: "2020-01-01", openFrom: "2027-02" }))).toBe(
    "409 payslip_month_issued",
  );
});
