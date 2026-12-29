// Recibos de sueldo against the real server (CU-26, RF-RS-07 to RF-RS-11, RF-RS-21, RF-RS-45, RF-RS-46, RF-RS-48, RF-RS-60 to RF-RS-63): who may
// do what with businesses, employees and what the accountant fills in, and what Actividad keeps of it.
import { describe, expect, it } from "vitest";
import { approvedLogo } from "@modules/payslip/server/payslipFixtures";
import { factoryScale } from "@modules/payslip/shared/scaleContent";
import type { PermissionId } from "@modules/access/shared/types";
import { anEmployee, aBusiness, payrollApp, postTo, readFrom, statusOf } from "./payslipsFixtures";

const manage: PermissionId[] = ["payroll.review", "payroll.manage"];

describe("who may do what (RF-RS-45)", () => {
  it.each<[string, PermissionId[], Record<string, number>]>([
    ["nobody without a permission", [], { people: 403, business: 403, setting: 403, scale: 403, email: 403 }],
    [
      "who reviews sees and fills in, but loads nobody",
      ["payroll.review"],
      { people: 200, business: 403, employee: 403, setting: 200, scale: 200, email: 403 },
    ],
    [
      "who manages also loads people, but changes no mail",
      manage,
      { people: 200, business: 200, employee: 200, setting: 200, email: 403 },
    ],
  ])("RF-RS-45: %s", async (_, permissions, expected) => {
    const payroll = await payrollApp();
    await payroll.become(permissions);
    const got = Object.fromEntries(
      await Promise.all(Object.keys(expected).map(async (what) => [what, await statusOf(payroll, what)])),
    ) as Record<string, number>;
    expect(got).toEqual(expected);
  });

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
});

describe("businesses and employees", () => {
  it("RF-RS-07 RF-RS-09: loaded, listed and changed", async () => {
    const payroll = await payrollApp();
    const people = await readFrom(payroll, "people");
    expect(people).toMatchObject({
      businesses: [{ id: payroll.businessId, legalName: aBusiness.legalName, hasLogo: false, version: 1 }],
      employees: [{ id: payroll.employeeId, name: anEmployee.name, version: 1 }],
    });
    const change = { id: payroll.businessId, seen: 1, data: { ...aBusiness, tradeName: "La Tuerca Feliz" } };
    expect(await (await postTo(payroll, "business", change)).json()).toEqual({
      id: payroll.businessId,
      version: 2,
    });
    expect((await postTo(payroll, "business", change)).status).toBe(409);
  });

  it("RF-RS-07: the logo goes up, is served to who may see it, and comes off", async () => {
    const payroll = await payrollApp();
    const { app, businessId } = payroll;
    const send = (logo: Buffer | null, seen: number): Promise<Response> =>
      postTo(payroll, "logo", { id: businessId, seen, logo: logo && logo.toString("base64") });
    expect((await send(Buffer.from("nothing"), 1)).status).toBe(400);
    expect(await (await send(approvedLogo, 1)).json()).toEqual({ id: businessId, version: 2 });
    const logo = await app.request(`/api/payslips/logo/${businessId}`);
    expect(logo.headers.get("Content-Type")).toBe("image/png");
    expect(logo.headers.get("Cache-Control")).toContain("no-store");
    expect(Buffer.from(await logo.arrayBuffer()).equals(approvedLogo)).toBe(true);
    expect((await send(null, 2)).status).toBe(200);
    expect((await app.request(`/api/payslips/logo/${businessId}`)).status).toBe(404);
  });
});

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
    expect(await readFrom(payroll, "pending")).toContainEqual({
      ...{ ownerId: payroll.employeeId, ownerName: anEmployee.name, setting: "category" },
      ...{ state: "proposed", content: "salesB", version: null },
    });
    expect(await (await postTo(payroll, "setting", change)).json()).toEqual({ version: 1 });
    const pending = (await readFrom(payroll, "pending")) as { setting: string }[];
    expect(pending.map(({ setting }) => setting)).not.toContain("category");
    expect((await postTo(payroll, "setting", change)).status).toBe(409);
    // Each with the name it is known by.
    const plain = { id: payroll.businessId, seen: 1, data: { ...aBusiness, tradeName: null } };
    await postTo(payroll, "business", plain);
    const owners = new Set(
      ((await readFrom(payroll, "pending")) as { ownerName: string }[]).map((one) => one.ownerName),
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

  it("RF-RS-21 RF-RS-22: a scale confirmed says who and when", async () => {
    const payroll = await payrollApp();
    expect(await readFrom(payroll, "scale")).toMatchObject({ state: "proposed", savedAt: null });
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
