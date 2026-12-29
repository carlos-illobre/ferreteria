// RF-RS-45 RF-RS-46: where a receipt goes is of who may issue it, also when it comes with somebody's other data (auditor PAY-2).
import { describe, expect, it } from "vitest";
import type { PermissionId } from "@modules/access/shared/types";
import { anEmployee, payrollApp, postTo, readFrom } from "./payslipsFixtures";

const manage: PermissionId[] = ["payroll.review", "payroll.manage"];

describe("where a receipt goes (RF-RS-45, RF-RS-46)", () => {
  const one = { ...anEmployee, file: "002", taxId: "20-00000002-8", email: "empleado2@ejemplo.com" };
  const codeOf = async (answer: Response): Promise<string> =>
    `${answer.status} ${String(((await answer.json()) as { code?: string }).code)}`;

  it("RF-RS-46: changing a mail asks to confirm who acts", async () => {
    const payroll = await payrollApp();
    await payroll.become([...manage, "payroll.issue"], { isConfirmed: false });
    const answer = await postTo(payroll, "email", { id: payroll.employeeId, seen: 1, email: null });
    expect(answer.status).toBe(403);
    expect(await answer.json()).toMatchObject({ code: "confirm_needed" });
    await payroll.become([...manage, "payroll.issue"]);
    const change = { id: payroll.employeeId, seen: 1, email: "empleado9@ejemplo.com" };
    expect(await (await postTo(payroll, "email", change)).json()).toEqual({
      id: payroll.employeeId,
      version: 2,
    });
    expect(await readFrom(payroll, "people")).toMatchObject({
      employees: [{ email: "empleado9@ejemplo.com" }],
    });
  });

  it("RF-RS-45: loading somebody with a mail also needs «Emitir», and confirming who acts", async () => {
    const payroll = await payrollApp();
    const add = (email: string | null): Promise<Response> =>
      postTo(payroll, "employee", {
        ...{ id: null, seen: null, data: { ...one, email, businessId: payroll.businessId } },
      });
    await payroll.become(manage);
    expect(await codeOf(await add(one.email))).toBe("403 no_permission");
    await payroll.become([...manage, "payroll.issue"], { isConfirmed: false });
    expect(await codeOf(await add(one.email))).toBe("403 confirm_needed");
    await payroll.become([...manage, "payroll.issue"]);
    expect((await add(one.email)).status).toBe(200);
    await payroll.become(manage);
    expect(await codeOf(await add(null))).toBe("409 payslip_tax_id_taken");
  });

  it("RF-RS-45: so does changing the CUIL of somebody with a mail; their other data does not", async () => {
    const payroll = await payrollApp();
    const { businessId, employeeId: id } = payroll;
    const change = (changes: object, seen: number): Promise<Response> =>
      postTo(payroll, "employee", { id, seen, data: { ...anEmployee, businessId, ...changes } });
    await payroll.become(manage);
    expect(await codeOf(await change({ taxId: one.taxId }, 1))).toBe("403 no_permission");
    expect((await change({ file: "007" }, 1)).status).toBe(200);
    await payroll.become([...manage, "payroll.issue"]);
    expect((await change({ taxId: one.taxId }, 2)).status).toBe(200);
    expect((await postTo(payroll, "email", { id, seen: 3, email: null })).status).toBe(200);
    await payroll.become(manage);
    expect((await change({ email: null }, 4)).status).toBe(200);
    expect(
      await codeOf(
        await postTo(payroll, "employee", { id: "nobody", seen: 1, data: { ...one, businessId } }),
      ),
    ).toBe("404 payslip_not_found");
  });
});
