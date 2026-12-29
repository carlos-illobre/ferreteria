// RF-RS-12 RF-RS-30 RF-RS-61 RF-RS-63: what is filled in counts from the first month without a receipt, which is made when the next one
// starts; the months issued are closed.
import { describe, expect, it } from "vitest";
import type { Transaction } from "kysely";
import type { PayslipTables } from "@modules/payslip/server/tables";
import { makeReceipts } from "@modules/payslip/server/makeReceipts";
import type { PendingRow } from "@shared/payslips/types";
import { factoryScale } from "@modules/payslip/shared/scaleContent";
import { aBusiness, anEmployee, type Payroll, payrollApp, postTo, readFrom } from "./payslipsFixtures";

// December's receipt, issued, as far as the data can tell.
const issueDecember = async ({ app }: Payroll): Promise<void> => {
  const db = app.db as unknown as Transaction<PayslipTables>;
  const write = { db, userId: app.userId, now: "2027-01-04T12:00:00.000Z" };
  await makeReceipts(write, { month: "2026-12" }, { today: "2027-01-04", newId: () => "r1" });
  await db.updateTable("payslip_receipt").set({ status: "issued", number: 1 }).execute();
};
const monthsMissing = async (payroll: Payroll, path: string): Promise<string[]> => [
  ...new Set(((await readFrom(payroll, path)) as PendingRow[]).map(({ month }) => month)),
];
const codeOf = async (answer: Response): Promise<string> =>
  `${answer.status} ${String(((await answer.json()) as { code?: string }).code)}`;

describe("the months open", () => {
  it("RF-RS-30 RF-RS-61: before the first receipt, the business's first month, also when it is another month already", async () => {
    const payroll = await payrollApp();
    const { businessId, employeeId } = payroll;
    const start = { id: businessId, seen: 1, data: { ...aBusiness, firstMonth: "2026-11" } };
    expect((await postTo(payroll, "business", start)).status).toBe(200);
    for (const path of ["scale", `employee/${employeeId}`, `business/${businessId}`])
      expect(await readFrom(payroll, path)).toMatchObject({ month: "2026-11" });
    expect(await monthsMissing(payroll, "pending")).toEqual(["2026-11"]);
    // The list of a receipt's own month.
    expect(await monthsMissing(payroll, "pending/2027-01")).toEqual(["2027-01"]);
  });

  it("RF-RS-30: a business that never said its first month reads the month it is", async () => {
    const payroll = await payrollApp();
    await payroll.app.db.updateTable("payslip_business").set({ first_month: null }).execute();
    expect(await monthsMissing(payroll, "pending")).toEqual(["2026-12"]);
    expect(await readFrom(payroll, "scale")).toMatchObject({ month: "2026-12" });
  });

  it("RF-RS-12 RF-RS-63: with December issued nothing counts from December, of anyone it reaches", async () => {
    const payroll = await payrollApp();
    const { businessId, employeeId } = payroll;
    await issueDecember(payroll);
    expect(await monthsMissing(payroll, "pending")).toEqual(["2027-01"]);
    const fill = (ownerId: string, datum: object): Promise<Response> =>
      postTo(payroll, "setting", { ownerId, seen: null, ...datum });
    const issued = "409 payslip_month_issued";
    expect(
      await codeOf(await fill(employeeId, { setting: "category", content: "salesB", from: "2026-12" })),
    ).toBe(issued);
    expect(await codeOf(await fill(businessId, { setting: "payroll", content: 1, from: "2026-12" }))).toBe(
      issued,
    );
    expect(await codeOf(await postTo(payroll, "scale", { seen: null, content: factoryScale }))).toBe(issued);
    expect((await fill(employeeId, { setting: "category", content: "salesB", from: "2027-01" })).status).toBe(
      200,
    );
    const moved = { ...anEmployee, businessId, startedOn: "2021-11-01" };
    expect(await codeOf(await postTo(payroll, "employee", { id: employeeId, seen: 1, data: moved }))).toBe(
      issued,
    );
  });
});
