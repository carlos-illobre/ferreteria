// What Recibos de sueldo leaves in Actividad (RF-RS-48, RF-AU-14, ADR-0061 §7): who did what, never an amount, a CUIL, a mail nor a name.
import { describe, expect, it } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { holdOnly } from "@backend/app/permissionFixtures";
import { aBusiness, anEmployee, everyPayroll, type Payroll, payrollApp, postTo } from "./payslipsFixtures";

// What Actividad's screen gets of an entry (GET /api/audit/entry/:id).
const shownOf = async ({ app, become }: Payroll, id: string): Promise<unknown> => {
  await holdOnly(app, []);
  await app.db.insertInto("user_role").values({ user_id: app.userId, role_id: "superAdmin" }).execute();
  const { changes } = (await (await app.request(`/api/audit/entry/${id}`)).json()) as { changes: unknown };
  await become(everyPayroll);
  return changes;
};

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

  it("RF-RS-48 RF-AU-19: the screen says that the CUIL, the CUIT and the business changed, never their value", async () => {
    const payroll = await payrollApp();
    const { businessId, employeeId } = payroll;
    const fresh = { id: null, seen: null, data: { ...aBusiness, taxId: "30-00000002-3" } };
    const { id: other } = (await (await postTo(payroll, "business", fresh)).json()) as { id: string };
    const moved = { ...anEmployee, taxId: "20-00000002-8", businessId: other };
    await postTo(payroll, "employee", { id: employeeId, seen: 1, data: moved });
    const shown = async (): Promise<string> =>
      JSON.stringify(await shownOf(payroll, (await lastEntry(payroll)).id));
    expect(await shown()).toContain('{"name":"CUIL","isHidden":true}');
    expect(await shown()).toContain('{"name":"Comercio","isHidden":true}');
    expect(await shown()).not.toMatch(new RegExp(`${other}|${businessId}|00000002`));
    const renumbered = { id: businessId, seen: 1, data: { ...aBusiness, taxId: "30-00000003-1" } };
    expect((await postTo(payroll, "business", renumbered)).status).toBe(200);
    expect(await shown()).toContain('{"name":"CUIT","isHidden":true}');
  });
});
