// What the accountant reads and fills in, against the real server (CU-26, RF-RS-21, RF-RS-22, RF-RS-57, RF-RS-59 to RF-RS-62, RNF-30).
import { describe, expect, it } from "vitest";
import { factoryScale } from "@modules/payslip/shared/scaleContent";
import type { PendingRow } from "@shared/payslips/types";
import { aBusiness, anEmployee, payrollApp, postTo, readFrom } from "./payslipsFixtures";

describe("what the accountant fills in", () => {
  it("RF-RS-60 RF-RS-61: what is missing, with whose it is; confirmed, it is not asked again", async () => {
    const payroll = await payrollApp();
    const change = {
      ownerId: payroll.employeeId,
      setting: "category",
      from: "2026-12",
      seen: null,
      content: "salesB",
    };
    const rows = (await readFrom(payroll, "pending")) as PendingRow[];
    expect(rows).toContainEqual({
      ...{ ownerId: payroll.employeeId, ownerName: anEmployee.name, setting: "category" },
      ...{ state: "proposed", content: "salesB", version: null, month: "2026-12" },
    });
    expect(await (await postTo(payroll, "setting", change)).json()).toEqual({ version: 1 });
    const pending = (await readFrom(payroll, "pending")) as PendingRow[];
    expect(pending.map(({ setting }) => setting)).not.toContain("category");
    expect((await postTo(payroll, "setting", change)).status).toBe(409);
    // Each with the name it is known by.
    const plain = { id: payroll.businessId, seen: 1, data: { ...aBusiness, tradeName: null } };
    await postTo(payroll, "business", plain);
    const owners = new Set(
      ((await readFrom(payroll, "pending")) as PendingRow[]).map((one) => one.ownerName),
    );
    expect([...owners].sort()).toEqual([
      "Comercio de Prueba S.R.L.",
      "Convenio de Empleados de Comercio",
      "Ejemplo, Ana",
    ]);
  });

  it("RF-RS-59: an employee's screen: their data, what they are paid, or that it is not known yet", async () => {
    const payroll = await payrollApp();
    expect(await readFrom(payroll, `employee/${payroll.employeeId}`)).toMatchObject({
      ...{
        employee: { name: anEmployee.name },
        business: { legalName: aBusiness.legalName },
        month: "2026-12",
      },
      ...{ ordinary: null, settings: expect.any(Array) as unknown },
    });
    expect(await readFrom(payroll, `business/${payroll.businessId}`)).toMatchObject({
      ...{ business: { version: 1 }, settings: expect.any(Array) as unknown },
    });
    for (const path of ["employee/nobody", "business/nobody"]) {
      expect((await payroll.app.request(`/api/payslips/${path}`)).status).toBe(404);
    }
  });

  it("RF-RS-57: what a voluntary extra would be from a month on, or what is missing to know it", async () => {
    const payroll = await payrollApp();
    const extra = await readFrom(payroll, `extra/${payroll.employeeId}/2026-12`);
    expect(extra).toMatchObject({
      extra: null,
      lacking: expect.arrayContaining(["category", "scale"]) as unknown,
    });
    for (const path of [`extra/${payroll.employeeId}/2026-13`, "extra/nobody/2026-12"]) {
      expect((await payroll.app.request(`/api/payslips/${path}`)).ok).toBe(false);
    }
  });

  it("RF-RS-21 RF-RS-22: a scale confirmed says who and when", async () => {
    const payroll = await payrollApp();
    expect(await readFrom(payroll, "scale")).toMatchObject({
      state: "proposed",
      savedAt: null,
      settings: [{ setting: "law" }, { setting: "bases" }],
    });
    expect((await postTo(payroll, "scale", { seen: null, content: factoryScale })).status).toBe(200);
    expect(await readFrom(payroll, "scale")).toMatchObject({ state: "confirmed", version: 1 });
  });

  it.each([
    ["setting", { setting: "category", content: "x".repeat(200) }],
    ["setting", { setting: "nothing", content: 1 }],
    ["scale", { content: { ...factoryScale, raise: [1e300] } }],
  ])("RNF-30: refuses a %s that is not one, without saying the value", async (path, change) => {
    const payroll = await payrollApp();
    const body = { ownerId: payroll.employeeId, from: "2026-12", seen: null, ...change };
    const { ownerId, from, ...scale } = body;
    const answer = await postTo(payroll, path, path === "scale" ? scale : { ownerId, from, ...scale });
    expect(answer.status).toBe(400);
    expect(await answer.text()).not.toMatch(/xxx|Infinity/);
  });
});
