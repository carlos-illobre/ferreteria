// Administración by parts (ADR-0047 §3, RF-US-19, permisos.md): what someone may not see is not sent, not even
// for the screen to hide it.
import { describe, expect, it } from "vitest";
import { openNotice } from "@backend/app/openNotice";
import { holdOnly } from "@backend/app/permissionFixtures";
import { testApp, type TestApp } from "@backend/app/testApp";
import type { PermissionId } from "@modules/access/shared/types";
import type { AdminParts } from "@shared/admin/types";

const partsFor = async (permissions: PermissionId[] | "superAdmin"): Promise<string[]> => {
  const app: TestApp = await testApp();
  await holdOnly(app, permissions === "superAdmin" ? [] : permissions);
  if (permissions === "superAdmin")
    await app.db.insertInto("user_role").values({ user_id: app.userId, role_id: "superAdmin" }).execute();
  return Object.keys((await (await app.request("/api/admin/admin")).json()) as object).sort();
};

describe("Administración by parts", () => {
  it("CU-02, CU-19: whoever may see everything gets the parameters, the categories, the shop's hours (RF-CF-04), «Datos públicos» (RF-CF-16), the emails and the roles", async () => {
    const app = await testApp();
    expect(Object.keys((await (await app.request("/api/admin/admin")).json()) as object).sort()).toEqual([
      "categories",
      "publicData",
      "roles",
      "shopHours",
      "users",
      "values",
    ]);
  });

  it.each([
    [["params.business"], ["categories", "shopHours", "values"]],
    [["params.edit"], ["publicData", "values"]],
    [["users.manage"], ["users"]],
    [["users.roles"], ["roles", "users"]],
    [["users.rolesSelf"], ["roles", "users"]],
    [
      ["users.manage", "roles.manage"],
      ["roles", "users"],
    ],
    ["superAdmin", ["publicData", "roles", "users", "values"]],
  ] as const)("ADR-0047 §3: with %j it gets only %j", async (permissions, parts) => {
    expect(await partsFor(permissions === "superAdmin" ? permissions : [...permissions])).toEqual(parts);
  });

  it("ADR-0047 §3: of the values, only the ones each permission changes", async () => {
    const app = await testApp();
    const valuesWith = async (permission: PermissionId): Promise<string[]> => {
      await holdOnly(app, [permission]);
      const { values } = (await (await app.request("/api/admin/admin")).json()) as AdminParts;
      return Object.keys(values ?? {});
    };
    expect(await valuesWith("params.edit")).toEqual(["diagramVersions"]);
    const business = await valuesWith("params.business");
    expect(business).toEqual(expect.arrayContaining(["pcts0", "pay4", "countDiff", "late", "costUp"]));
    expect(business).not.toContain("diagramVersions");
  });

  it("ADR-0047 §9, RF-US-21: the notices by permission go to the SuperAdministrador only", async () => {
    const app: TestApp = await testApp();
    await openNotice(app.db, {
      kind: "ownerRoles",
      params: { roles: "SuperAdministrador", hasSignedIn: true },
      now: new Date("2026-12-16T15:00:00.000Z"),
    });
    await holdOnly(app, []);
    await app.db.insertInto("user_role").values({ user_id: app.userId, role_id: "superAdmin" }).execute();
    const { notices } = (await (await app.request("/api/admin/admin")).json()) as AdminParts;
    expect(notices?.map(({ place, when }) => [place, when])).toEqual([["users", "Hoy, 12:00"]]);
    await holdOnly(app, ["users.manage", "users.roles", "roles.manage", "params.edit"]);
    expect(await (await app.request("/api/admin/admin")).json()).not.toHaveProperty("notices");
  });

  it("RF-AU-15: the years of the activity lowered are told in Parámetros, to the SuperAdministrador only", async () => {
    const app: TestApp = await testApp();
    const now = new Date("2026-12-16T15:00:00.000Z");
    await openNotice(app.db, {
      ...{ kind: "auditKeepingLowered", now },
      params: { before: 10, after: 3, since: "23 de diciembre" },
    });
    await holdOnly(app, []);
    await app.db.insertInto("user_role").values({ user_id: app.userId, role_id: "superAdmin" }).execute();
    const { notices } = (await (await app.request("/api/admin/admin")).json()) as AdminParts;
    expect(notices?.map(({ place }) => place)).toEqual(["activity"]);
    await holdOnly(app, ["params.edit", "users.manage"]);
    expect(await (await app.request("/api/admin/admin")).json()).not.toHaveProperty("notices");
  });

  it("RF-US-19: without any permission of Administración, 403 and nothing of it", async () => {
    const app = await testApp();
    await holdOnly(app, ["sell.charge", "roles.manage"]);
    const response = await app.request("/api/admin/admin");
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: "no_permission" });
  });
});
