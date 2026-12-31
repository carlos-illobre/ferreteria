// RF-RS-45: over a world with a salary receipt and its anomaly, no read says anything of them to a role without the salaries, and no
// action lets one in by an error.
import { expect, it } from "vitest";
import { featureModules } from "@backend/app/featureModules";
import { featureRoutes } from "@backend/app/featureRoutes";
import { holdOnly } from "@backend/app/permissionFixtures";
import { dailyTask } from "@backend/daily/unissuedReceipts";
import { administratorPermissions, businessRoles } from "@shared/roles/factoryRoles";
import { everyPayroll, type Payroll, postTo, settledApp } from "./payslipsFixtures";

const marks = /Ejemplo, Ana|27-00000001-4|empleado1@|Tornillo Contento|30-00000001-5/i;
const roles: [string, readonly string[]][] = [
  ["Administrador", administratorPermissions],
  ...businessRoles.map(({ name, permissions }): [string, readonly string[]] => [name, permissions]),
];
const without = roles.filter(([, permissions]) => !permissions.some((id) => id.startsWith("payroll")));

const readsOf = (ids: string[]): string[] =>
  featureRoutes(featureModules.routes)
    .filter(({ method }) => method === "GET")
    .flatMap(({ path }) => {
      const dated = path.replace(/:month\{.*\}/, "2026-12");
      return dated.includes(":") ? ids.map((id) => dated.replace(/:\w+/, id)) : [dated];
    });

const world = async (): Promise<{ payroll: Payroll; reads: string[] }> => {
  const payroll = await settledApp();
  const { app, employeeId, businessId } = payroll;
  expect((await postTo(payroll, "receipts/make", { month: "2026-12", employeeId })).status).toBe(200);
  await app.db
    .updateTable("payslip_receipt")
    .set({ status: "approved", approved_at: "2027-01-04T15:00:00.000Z" })
    .execute();
  const { id } = await app.db.selectFrom("payslip_receipt").select("id").executeTakeFirstOrThrow();
  const ids = [employeeId, businessId, id];
  await dailyTask({ db: app.db, clock: () => new Date("2027-01-20T15:00:00.000Z") } as never);
  expect(await app.db.selectFrom("anomaly").select("type").execute()).toContainEqual({
    type: "receiptUnissued",
  });
  return { payroll, reads: [...new Set(readsOf(ids))] };
};

it("RF-RS-45: neither the Administrador nor Encargado nor Gerente finds anything of a salary in any screen", async () => {
  const { payroll, reads } = await world();
  const { app } = payroll;
  expect(without.map(([name]) => name)).toEqual(["Administrador", "Encargado", "Gerente"]);
  for (const [name, permissions] of without) {
    await holdOnly(app, [...permissions]);
    for (const path of reads) {
      const answer = await app.request(path);
      const text = await answer.text();
      expect([name, path, marks.exec(text)?.[0]]).toEqual([name, path, undefined]);
      expect([name, path, text.includes("receiptUnissued")]).toEqual([name, path, false]);
      expect([name, path, answer.status < 500]).toEqual([name, path, true]);
    }
  }
  // What is looked for is there, for who may see it.
  await payroll.become(everyPayroll);
  expect(marks.test(await (await app.request("/api/payslips/people")).text())).toBe(true);
}, 60_000);
