// Why an action was let through (RF-AU-08, ADR-0050 §4, ADR-0047 §1), on invented routes with audit: the permission
// of allow and of each operation's check, the roles that gave it then (also by what they need), how the session
// confirmed who acts, and «cualquiera que entra».
import { describe, expect, it, vi } from "vitest";
import { anyoneSignedIn } from "@modules/access/server/anyoneSignedIn";
import { entriesOf } from "./auditLogFixtures";
import { auditTestModules, post } from "./auditRouteFixtures";
import { holdOnly } from "./permissionFixtures";
import { testApp, type TestApp } from "./testApp";

vi.mock("@shared/audit/auditTypeCatalog", async (importOriginal) =>
  (await import("./auditDeclarationFixtures")).withTestTypes(await importOriginal()),
);
vi.mock("./auditTables", async (importOriginal) =>
  (await import("./auditDeclarationFixtures")).withTestTables(await importOriginal()),
);

const reasonsAfter = async (test: TestApp, path: string): Promise<unknown> => {
  expect((await test.request(`/api/auditTest/${path}`, post)).status).toBe(200);
  return (await entriesOf(test.db))[0]?.reasons;
};

const onlyRoleOf = async (test: TestApp): Promise<{ roleId: string; roleName: string }> => {
  const { id, name } = await test.db
    .selectFrom("user_role")
    .innerJoin("role", "role.id", "user_role.role_id")
    .select(["role.id", "role.name"])
    .where("user_role.user_id", "=", test.userId)
    .executeTakeFirstOrThrow();
  return { roleId: id, roleName: name };
};

describe("audit: why", () => {
  it("RF-AU-08: the route's permission, with its name and the role that gave it, by its name then", async () => {
    const test = await testApp(auditTestModules);
    await holdOnly(test, ["params.edit"]);
    const role = await onlyRoleOf(test);
    expect(await reasonsAfter(test, "save")).toEqual([
      { permission: "params.edit", name: "Parámetros del sistema", grantedBy: [role], confirmation: null },
    ]);
  });

  it("RF-AU-08: a role that gives it by what another of its permissions needs", async () => {
    const test = await testApp(auditTestModules);
    await holdOnly(test, ["customers.edit"]);
    const role = await onlyRoleOf(test);
    expect(await reasonsAfter(test, "customers")).toMatchObject([
      { permission: "customers.view", grantedBy: [role] },
    ]);
  });

  it("RF-AU-08: what anyone signed in may do says so", async () => {
    const test = await testApp(auditTestModules);
    expect(await reasonsAfter(test, "anyone")).toEqual([
      {
        permission: anyoneSignedIn,
        name: "Lo puede hacer cualquiera que entra",
        grantedBy: [],
        confirmation: null,
      },
    ]);
  });

  it("ADR-0047 §1: the permission an operation checks inside the handler, not «cualquiera que entra»", async () => {
    const test = await testApp(auditTestModules);
    expect(await reasonsAfter(test, "checked")).toMatchObject([{ permission: "params.edit" }]);
  });

  it("RF-AU-08: a permission that asks to confirm says how and when the session confirmed", async () => {
    const test = await testApp(auditTestModules);
    await test.db
      .updateTable("session")
      .set({ confirmed_until: "2026-12-16T15:04:00.000Z", confirmed_with: "fingerprint" })
      .execute();
    expect(await reasonsAfter(test, "power")).toMatchObject([
      {
        permission: "fixed.giveAdmin",
        grantedBy: [{ roleId: "superAdmin", roleName: "SuperAdministrador" }],
        confirmation: { method: "fingerprint", at: "2026-12-16T14:59:00.000Z" },
      },
    ]);
  });

  it("RF-AU-08: a session confirmed before its method was kept says no method", async () => {
    const test = await testApp(auditTestModules);
    await test.db.updateTable("session").set({ confirmed_until: "2026-12-16T15:04:00.000Z" }).execute();
    expect(await reasonsAfter(test, "power")).toMatchObject([
      { permission: "fixed.giveAdmin", confirmation: null },
    ]);
  });
});
