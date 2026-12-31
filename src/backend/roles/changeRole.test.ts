// Creating and changing a role (CU-19 RF-US-16, RF-US-17, RF-US-24, RF-US-26, RF-US-27; ADR-0047 §2): the name does
// not repeat, the limits hold, a role someone else changed meanwhile is not overwritten, a permission goes with what
// it needs, the Administrador changes only with its own permission and whoever holds the role is told.
import { afterEach, describe, expect, it, vi } from "vitest";
import { holdOnly } from "@backend/app/permissionFixtures";
import { postJson } from "@backend/app/postJson";
import { testApp, type TestApp } from "@backend/app/testApp";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { securityLimits } from "@shared/security/securityLimits";
import type { RoleEdit } from "@shared/roles/types";
import { roleNamed } from "./rolesFixtures";

const draft: RoleEdit = {
  id: null,
  version: 0,
  name: "Caja",
  description: "",
  permissions: ["sales.view", "cash.manage"],
};
const save = (app: TestApp, edit: Partial<RoleEdit>, headers?: Record<string, string>): Promise<Response> =>
  app.request("/api/roles/save", postJson({ ...draft, ...edit }, headers));
const codeOf = async (response: Response): Promise<[number, unknown]> => [
  response.status,
  ((await response.json()) as { code?: string }).code,
];

afterEach(() => {
  vi.restoreAllMocks();
});

describe("POST /api/roles/save", () => {
  it("RF-US-16: a new role is saved and answered as Roles lists it", async () => {
    const app = await testApp();
    const response = await save(app, { name: " Caja ", description: "La caja del día" });
    const { role } = (await response.json()) as { role: unknown };
    expect(role).toMatchObject({ name: "Caja", description: "La caja del día", people: 0, version: 1 });
    expect(role).toMatchObject({ permissions: ["sales.view", "cash.manage"] });
    expect(await roleNamed(app, "Caja")).toEqual(role);
  });

  it("RF-US-16: a role changes its name, description and permissions, and its version goes up", async () => {
    const app = await testApp();
    const { id } = await roleNamed(app, "Mostrador");
    const permissions = ["sell.charge", "sales.view", "cash.manage"];
    const edit = { id, version: 1, name: "Mostrador y caja", permissions };
    expect((await save(app, edit)).status).toBe(200);
    expect(await roleNamed(app, "Mostrador y caja")).toMatchObject({
      version: 2,
      permissions: ["sell.charge", "sales.view", "cash.manage"],
    });
  });

  it.each([
    ["another role's, whatever its capitals", "MOSTRADOR"],
    ["a fixed role's", "administrador"],
  ])("RF-US-16, RF-US-17: a name that is %s is refused: 409", async (_, name) => {
    expect(await codeOf(await save(await testApp(), { name }))).toEqual([409, "role_name_taken"]);
  });

  it.each([
    ["a name of 41 letters", { name: "a".repeat(41) }],
    ["a description of 201", { description: "b".repeat(201) }],
    ["no name", { name: "  " }],
  ])("RF-US-26: %s is refused: 400", async (_, edit) => {
    expect(await codeOf(await save(await testApp(), edit))).toEqual([400, "invalid_value"]);
  });

  it("RF-US-26, RF-CF-17: with securityLimits.roles roles no other is made: 409", async () => {
    const app = await testApp();
    const seeded = (await app.db.selectFrom("role").select("id").execute()).length;
    for (let index = seeded; index < securityLimits.roles; index++)
      expect((await save(app, { name: `Rol ${index}` })).status).toBe(200);
    expect(await codeOf(await save(app, { name: "Uno más" }))).toEqual([409, "too_many_roles"]);
  });

  it("RF-US-27: a change over a role someone else changed meanwhile is not saved: 409", async () => {
    const app = await testApp();
    const { id } = await roleNamed(app, "Mostrador");
    expect((await save(app, { id, version: 1, name: "Mostrador" })).status).toBe(200);
    expect(await codeOf(await save(app, { id, version: 1, name: "Otro" }))).toEqual([409, "role_changed"]);
    expect((await roleNamed(app, "Mostrador")).version).toBe(2);
  });

  it("RF-US-16: a permission without what it needs is refused: 400", async () => {
    const response = await save(await testApp(), { permissions: ["cash.manage"] });
    expect(await codeOf(response)).toEqual([400, "needs_permission"]);
  });

  it("RF-US-17: no role has a permission of the SuperAdministrador: 400", async () => {
    const response = await save(await testApp(), { permissions: ["fixed.giveAdmin"] });
    expect(await codeOf(response)).toEqual([400, "exclusive_permission"]);
  });

  it("SRV-2 ADR-0047 §2: «Roles» alone does not turn the role one holds into everything: 403, nothing changes", async () => {
    const app = await testApp();
    await holdOnly(app, ["roles.manage"]);
    // The role holding only «Roles», with a name of its own.
    await app.db
      .updateTable("role")
      .set({ name: "Arma roles", name_key: "arma roles" })
      .where("name", "like", "Solo %")
      .execute();
    const mine = await roleNamed(app, "Arma roles");
    const everything = permissionCatalog.permissions
      .map(({ id }) => id)
      .filter((id) => !permissionCatalog.exclusive.has(id));
    // Nor by a new one, to be given later: that one holds none that guard it (guardedRoles.test.ts).
    const common = everything.filter((id) => !permissionCatalog.guarded.has(id));
    const { id, version, name } = mine;
    const response = await save(app, { id, version, name, permissions: everything });
    expect(await codeOf(response)).toEqual([403, "no_permission"]);
    expect(await codeOf(await save(app, { permissions: common }))).toEqual([403, "not_own_permission"]);
    expect(await roleNamed(app, "Arma roles")).toEqual(mine);
    expect(
      (await app.request("/api/admin/addUser", postJson({ email: "usuario9@ejemplo.com" }))).status,
    ).toBe(403);
  });

  it("SRV-2 ADR-0047 §2: a new role holds only what its maker holds", async () => {
    const app = await testApp();
    await holdOnly(app, ["roles.manage", "sales.view"]);
    expect(await codeOf(await save(app, { permissions: ["sales.view"] }))).toEqual([200, undefined]);
    expect(await codeOf(await save(app, { name: "Otra" }))).toEqual([403, "not_own_permission"]);
  });

  it("RF-US-32 RF-RS-45: with «Dar roles» and «Darse roles» too (an Administrador), a role with any permission, also the salaries", async () => {
    const app = await testApp();
    await holdOnly(app, ["roles.manage", "users.roles", "users.rolesSelf"]);
    const permissions = ["sales.view", "payroll.review"];
    expect(await codeOf(await save(app, { permissions }))).toEqual([200, undefined]);
  });

  it("SRV-2 RF-US-29 RF-US-32: the SuperAdministrador is not limited, and a common role asks it for no confirmation", async () => {
    const app = await testApp();
    await holdOnly(app, []);
    await app.db.insertInto("user_role").values({ user_id: app.userId, role_id: "superAdmin" }).execute();
    expect(await codeOf(await save(app, { permissions: ["params.edit"] }))).toEqual([200, undefined]);
  });
});
