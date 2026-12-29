// Recibos de sueldo against the real server (CU-26, RF-RS-07 to RF-RS-11, RF-RS-21, RF-RS-45, RF-RS-46, RF-RS-48, RF-RS-60 to RF-RS-63): who may
// do what with businesses, employees and what the accountant fills in, and what Actividad keeps of it.
import { describe, expect, it } from "vitest";
import { approvedLogo } from "@modules/payslip/server/payslipFixtures";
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
});

describe("businesses and employees", () => {
  it("RF-RS-07 RF-RS-09: loaded, listed and changed", async () => {
    const payroll = await payrollApp();
    const people = await readFrom(payroll, "people");
    expect(people).toMatchObject({
      businesses: [{ id: payroll.businessId, legalName: aBusiness.legalName, hasLogo: false, version: 1 }],
      employees: [
        {
          id: payroll.employeeId,
          name: anEmployee.name,
          version: 1,
          category: "salesB",
          hours: 48,
          ordinary: null,
        },
      ],
    });
    const change = { id: payroll.businessId, seen: 1, data: { ...aBusiness, tradeName: "La Tuerca Feliz" } };
    expect(await (await postTo(payroll, "business", change)).json()).toEqual({
      id: payroll.businessId,
      version: 2,
    });
    expect((await postTo(payroll, "business", change)).status).toBe(409);
  });

  it("RNF-30: somebody new gets their id from the server, never from who sends it", async () => {
    const payroll = await payrollApp();
    const data = { ...aBusiness, taxId: "30-00000002-3" };
    for (const [id, seen] of [
      ["mine", null],
      [payroll.businessId, null],
      [null, 1],
    ]) {
      expect((await postTo(payroll, "business", { id, seen, data })).status).toBe(400);
      const employee = { ...anEmployee, businessId: payroll.businessId };
      expect((await postTo(payroll, "employee", { id, seen, data: employee })).status).toBe(400);
    }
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
