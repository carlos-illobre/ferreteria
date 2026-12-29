// RNF-30 RF-AN-05: what a person may well type wrong in Recibos de sueldo is a value out of its bounds, never an attack in Anomalías.
import { describe, expect, it } from "vitest";
import { aBusiness, anEmployee, payrollApp, postTo } from "./payslipsFixtures";

describe("typed by hand", () => {
  it.each<[string, string, object]>([
    ["a CUIT with a wrong digit", "business", { taxId: "30-00000001-6" }],
    ["a CUIT cut short", "business", { taxId: "30" }],
    ["an empty name", "business", { legalName: "  " }],
    ["a drawing in an address", "business", { address: "Calle 1 \u2605" }],
    ["a company's number for a person", "employee", { taxId: "30-00000001-5" }],
    ["a day that does not exist", "employee", { startedOn: "2026-02-31" }],
    ["a day of another century", "employee", { startedOn: "0201-01-01" }],
    ["leaving before starting", "employee", { leftOn: "2001-01-01" }],
    ["a mail that is not one", "employee", { email: "ana" }],
  ])("RNF-30: %s", async (_, path, change) => {
    const payroll = await payrollApp();
    const data =
      path === "business"
        ? { ...aBusiness, taxId: "30-00000002-3", ...change }
        : { ...anEmployee, businessId: payroll.businessId, taxId: "20-00000002-8", ...change };
    const answer = await postTo(payroll, path, { id: null, seen: null, data });
    expect([answer.status, ((await answer.json()) as { code: string }).code]).toEqual([400, "invalid_value"]);
  });

  it.each([
    ["hours", { hours: 50, fullWeek: 48 }],
    ["hours", { hours: 7.3, fullWeek: 48 }],
    ["hours", { hours: 48, fullWeek: 40 }],
    ["seniorityFrom", "2026-02-31"],
    ["dues", { unionRate: 90_000, federationRate: 50 }],
    ["bases", { least: 200, greatest: 100 }],
    ["healthInsurer", "\u2605"],
  ])("RNF-30: «%s» as %j", async (setting, content) => {
    const payroll = await payrollApp();
    const change = { ownerId: payroll.employeeId, setting, from: "2026-12", seen: null, content };
    const { code } = (await (await postTo(payroll, "setting", change)).json()) as { code: string };
    expect(["invalid_value", "payslip_invalid_value"]).toContain(code);
  });
});
