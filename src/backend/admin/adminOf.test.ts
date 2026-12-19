// Administración by parts (ADR-0047 §3, RF-US-19, permisos.md): what someone may not see is not sent, not even
// for the screen to hide it.
import { describe, expect, it } from "vitest";
import { holdOnly } from "@backend/app/permissionFixtures";
import { testApp, type TestApp } from "@backend/app/testApp";
import type { PermissionId } from "@modules/access/shared/types";

const partsFor = async (permissions: PermissionId[] | "superAdmin"): Promise<string[]> => {
  const app: TestApp = await testApp();
  await holdOnly(app, permissions === "superAdmin" ? [] : permissions);
  if (permissions === "superAdmin")
    await app.db.insertInto("user_role").values({ user_id: app.userId, role_id: "superAdmin" }).execute();
  return Object.keys((await (await app.request("/api/admin/admin")).json()) as object).sort();
};

describe("Administración by parts", () => {
  it("CU-02, CU-19: whoever may see everything gets the parameters, the categories, the emails and the roles", async () => {
    const app = await testApp();
    expect(Object.keys((await (await app.request("/api/admin/admin")).json()) as object).sort()).toEqual([
      "categories",
      "roles",
      "users",
      "values",
    ]);
  });

  it.each([
    [["params.edit"], ["categories", "values"]],
    [["users.manage"], ["users"]],
    [["users.roles"], ["roles", "users"]],
    [["users.rolesSelf"], ["roles", "users"]],
    [
      ["users.manage", "roles.manage"],
      ["roles", "users"],
    ],
    ["superAdmin", ["roles", "users"]],
  ] as const)("ADR-0047 §3: with %j it gets only %j", async (permissions, parts) => {
    expect(await partsFor(permissions === "superAdmin" ? permissions : [...permissions])).toEqual(parts);
  });

  it("RF-US-19: without any permission of Administración, 403 and nothing of it", async () => {
    const app = await testApp();
    await holdOnly(app, ["sell.charge", "roles.manage"]);
    const response = await app.request("/api/admin/admin");
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: "no_permission" });
  });
});
