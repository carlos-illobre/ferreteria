// The screen Roles (CU-19 RF-US-16, RF-US-17; ADR-0047 §3): every role, the fixed ones first with what the system
// says they are, how many people hold each and its permissions with what they need; only with its permission.
import { afterEach, describe, expect, it, vi } from "vitest";
import { holdOnly } from "@backend/app/permissionFixtures";
import { testApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";
import { accessSetup } from "@backend/app/access";
import { fixedRoleTexts } from "@shared/roles/fixedRoleTexts";
import { roleLimits } from "@shared/roles/roleLimits";
import { securityLimits } from "@shared/security/securityLimits";
import { addPerson, holdOnlySuperAdmin } from "@backend/app/roleFixtures";
import { listedRoles } from "./rolesFixtures";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("GET /api/roles/roles", () => {
  it("RF-US-17: the two fixed roles first, with what they are; then the rest by name, with how many hold each", async () => {
    const app = await testApp();
    await addPerson(app, { id: "other", roles: [commonIds.roles.business] });
    const roles = await listedRoles(app);
    expect(roles.map(({ name, people, fixed }) => [name, people, fixed])).toEqual([
      ["SuperAdministrador", 1, "superAdmin"],
      ["Administrador", 1, "admin"],
      ["Mostrador", 0, undefined],
      ["Todo el negocio", 2, undefined],
    ]);
    expect(roles[0]).toMatchObject({ description: fixedRoleTexts.superAdmin, version: 1 });
    expect(roles[0]?.permissions).toEqual([
      "anomalies.security",
      "fixed.rolesOfAdmin",
      "fixed.giveAdmin",
      "fixed.giveSuperAdmin",
      "fixed.removeAccount",
      "backups.manage",
      "secrets.manage",
      "fixed.editAdmin",
      "audit.manage",
    ]);
    expect(roles[1]?.description).toBe(fixedRoleTexts.admin);
    expect(roles[2]).toMatchObject({ description: "", permissions: ["sell.charge", "products.view"] });
  });

  it("ADR-0047 §2: a common role someone with Administrador holds is marked; the fixed ones never", async () => {
    const roles = await listedRoles(await testApp());
    expect(roles.map(({ name, isHeldByAdmin }) => [name, isHeldByAdmin])).toEqual([
      ["SuperAdministrador", undefined],
      ["Administrador", undefined],
      ["Mostrador", undefined],
      ["Todo el negocio", true],
    ]);
  });

  it("ADR-0047 §3: with only «Roles» the screen opens", async () => {
    const app = await testApp();
    await holdOnly(app, ["roles.manage"]);
    expect((await app.request("/api/roles/roles")).status).toBe(200);
  });

  it("RF-US-17: with only the SuperAdministrador too, to change the Administrador", async () => {
    const app = await testApp();
    await holdOnlySuperAdmin(app);
    expect((await app.request("/api/roles/roles")).status).toBe(200);
  });

  it("RF-US-26, RF-CF-17: the screen's limits are the server's, both from securityLimits", () => {
    expect([roleLimits.roles, roleLimits.perPerson]).toEqual([
      accessSetup.limits.roles,
      accessSetup.limits.rolesPerUser,
    ]);
    expect(accessSetup.limits).toEqual({
      roles: securityLimits.roles,
      rolesPerUser: securityLimits.rolesPerPerson,
    });
  });
});
