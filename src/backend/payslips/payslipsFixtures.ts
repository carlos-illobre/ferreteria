// Tests only (CU-26): the real server with an invented business and an invented employee, signed in with the permissions a test asks for.
import { confirmedNow } from "@backend/app/confirmFixtures";
import { holdOnly } from "@backend/app/permissionFixtures";
import { postJson } from "@backend/app/postJson";
import { testApp, type TestApp } from "@backend/app/testApp";
import { agreementId } from "@modules/payslip/shared/agreementId";
import { settings } from "@modules/payslip/shared/settings";
import { allRows } from "@modules/payslip/shared/settledFixtures";
import { factoryScale } from "@modules/payslip/shared/scaleContent";
import type { PermissionId } from "@modules/access/shared/types";
import type { SavedRef } from "@shared/payslips/types";

export const aBusiness = {
  ...{ legalName: "Comercio de Prueba S.R.L.", tradeName: "El Tornillo Contento" },
  ...{ taxId: "30-00000001-5", address: "Calle Inventada 123, Ciudad de Ejemplo" },
  paymentPlace: null,
  firstMonth: "2026-12",
};
export const anEmployee = {
  ...{ file: "001", name: "Ejemplo, Ana", taxId: "27-00000001-4" },
  ...{ startedOn: "2021-12-01", leftOn: null, email: "empleado1@ejemplo.com" },
};

export const everyPayroll: PermissionId[] = ["payroll.review", "payroll.manage", "payroll.issue"];

export interface Payroll {
  app: TestApp;
  businessId: string;
  employeeId: string;
  // Leaves the test's user with only these permissions.
  become: (permissions: readonly PermissionId[], asked?: { isConfirmed: boolean }) => Promise<void>;
}

export const postTo = ({ app }: Pick<Payroll, "app">, path: string, body: unknown): Promise<Response> =>
  app.request(`/api/payslips/${path}`, postJson(body));
export const readFrom = async ({ app }: Payroll, path: string): Promise<unknown> =>
  (await app.request(`/api/payslips/${path}`)).json();

export const payrollApp = async (): Promise<Payroll> => {
  const app = await testApp();
  const become: Payroll["become"] = async (permissions, { isConfirmed } = { isConfirmed: true }) => {
    await holdOnly(app, [...permissions]);
    await app.db.updateTable("session").set({ confirmed_until: null }).execute();
    if (isConfirmed) await confirmedNow(app);
  };
  // The common roles of the tests have no salary permission (RF-RS-45).
  await become(everyPayroll);
  const add = async (path: string, data: object): Promise<string> =>
    ((await (await postTo({ app }, path, { id: null, seen: null, data })).json()) as SavedRef).id;
  const businessId = await add("business", aBusiness);
  const employeeId = await add("employee", { ...anEmployee, businessId });
  return { app, businessId, employeeId, become };
};

// With everything the accountant has to fill in, confirmed from December 2026.
export const settledApp = async (): Promise<Payroll> => {
  const payroll = await payrollApp();
  const { businessId, employeeId, app } = payroll;
  const owners = { business: businessId, employee: employeeId, agreement: agreementId };
  const saved = { version: 1, saved_at: "2026-12-11T12:00:00.000Z", saved_by: app.userId };
  const rows = allRows.map(({ setting, from, until, content, source }) => ({
    ...{ owner_id: owners[settings[setting].owner], setting, from_month: from, until_month: until },
    ...{ content: JSON.stringify(content), source, basis: null, ...saved },
  }));
  await app.db.insertInto("payslip_setting").values(rows).execute();
  await app.db
    .insertInto("payslip_scale")
    .values({ content: JSON.stringify(factoryScale), ...saved })
    .execute();
  return payroll;
};

// The status of doing each thing, with a body that is right.
export const statusOf = async (payroll: Payroll, what: string): Promise<number> => {
  const { businessId, employeeId: id, app } = payroll;
  const bodies: Record<string, unknown> = {
    business: { id: null, seen: null, data: { ...aBusiness, taxId: "30-00000002-3" } },
    employee: {
      id: null,
      seen: null,
      data: { ...anEmployee, businessId, taxId: "20-00000002-8", email: null },
    },
    email: { id, seen: 1, email: null },
    setting: { ownerId: id, setting: "category", from: "2026-12", seen: null, content: "salesB" },
    scale: { seen: null, content: factoryScale },
  };
  const answer =
    what === "people" ? app.request("/api/payslips/people") : postTo(payroll, what, bodies[what]);
  return (await answer).status;
};
