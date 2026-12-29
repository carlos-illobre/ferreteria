// What Recibos de sueldo leaves in Actividad (RF-RS-48, RF-AU-14, ADR-0061 §7): who did what, never an amount, a CUIL, a mail nor a name.
import { describe, expect, it } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { anEmployee, type Payroll, payrollApp, postTo } from "./payslipsFixtures";

const lastEntry = async ({ app }: Payroll): Promise<Awaited<ReturnType<typeof entriesOf>>[number]> =>
  (await entriesOf(app.db)).at(-1) as never;

describe("Actividad (RF-RS-48)", () => {
  it("RF-RS-48 RF-AU-14: says what changed, with the employee's number and no amount, CUIL, mail nor name", async () => {
    const payroll = await payrollApp();
    const { employeeId: id } = payroll;
    await postTo(payroll, "employee", {
      id,
      seen: 1,
      data: { ...anEmployee, businessId: payroll.businessId, name: "Otro Nombre" },
    });
    const changed = await lastEntry(payroll);
    expect(phraseOf(changed)).toBe("Cambió los datos de un empleado");
    expect(JSON.stringify(changed)).not.toMatch(/Otro Nombre|Ejemplo|00000001|@/);
    expect(changed).toMatchObject({
      type: "payslips.employeeSaved",
      targets: [{ kind: "employee", id, name: null }],
    });
    const agreed = {
      ownerId: id,
      setting: "agreedPay",
      from: "2026-12",
      seen: null,
      content: { as: "net", cents: 190_000_001 },
    };
    await postTo(payroll, "setting", agreed);
    const filled = await lastEntry(payroll);
    expect(phraseOf(filled)).toBe("Completó un dato de sueldos");
    expect(JSON.stringify(filled)).not.toContain("190000001");
    expect(JSON.stringify(filled)).toContain("agreedPay");
  });
});
