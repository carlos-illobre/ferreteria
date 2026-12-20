// The fixed roles in Roles (CU-19 RF-US-17, RF-US-24, RF-US-29; ADR-0047 §2): the Administrador changes its
// permissions only with «Cambiar el rol Administrador», and keeps its name; nobody changes the SuperAdministrador;
// whoever holds a changed role is told; a save repeated with the same key is done once.
import { afterEach, describe, expect, it, vi } from "vitest";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { postJson } from "@backend/app/postJson";
import { testApp, type TestApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";
import type { RoleEdit } from "@shared/roles/types";
import { holdOnly } from "@backend/app/permissionFixtures";
import { addPerson, holdOnlySuperAdmin, toldUsers } from "@backend/app/roleFixtures";
import { roleNamed } from "./rolesFixtures";

const save = (app: TestApp, edit: RoleEdit, headers?: Record<string, string>): Promise<Response> =>
  app.request("/api/roles/save", postJson(edit, headers));
const adminWith = (permissions: string[]): RoleEdit => ({
  id: "admin",
  version: 1,
  name: "Administrador",
  description: "",
  permissions,
});
const withSales = adminWith(["params.edit", "users.manage", "roles.manage", "sales.view"]);

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the fixed roles in Roles", () => {
  it("RF-US-17: without «Cambiar el rol Administrador», the Administrador does not change: 403", async () => {
    const app = await testApp();
    await app.db.deleteFrom("user_role").where("role_id", "=", "superAdmin").execute();
    const response = await save(app, withSales);
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: "no_permission", permission: "fixed.editAdmin" });
  });

  it("RF-US-17, RF-US-24, RF-US-29: with it and a recent confirmation, its permissions change and whoever holds it is told", async () => {
    const app = await testApp();
    await holdOnlySuperAdmin(app);
    await addPerson(app, { id: "other", roles: ["admin"] });
    const told = toldUsers();
    expect(await (await save(app, withSales)).json()).toMatchObject({ code: "confirm_needed" });
    await confirmedNow(app);
    expect((await save(app, withSales)).status).toBe(200);
    expect((await roleNamed(app, "Administrador")).permissions).toEqual([
      "sales.view",
      "params.edit",
      "users.manage",
      "roles.manage",
    ]);
    expect(told()).toEqual(["other"]);
  });

  it("RF-US-17: the Administrador keeps its name; nobody changes the SuperAdministrador", async () => {
    const app = await testApp();
    expect((await save(app, { ...withSales, name: "Jefe" })).status).toBe(409);
    const superAdmin = { ...withSales, id: "superAdmin", name: "SuperAdministrador" };
    expect(await (await save(app, superAdmin)).json()).toMatchObject({ code: "role_fixed" });
  });

  it("RF-US-24: a common role changed tells whoever holds it; a new one, nobody", async () => {
    const app = await testApp();
    await addPerson(app, { id: "other", roles: [commonIds.roles.counter] });
    const told = toldUsers();
    const { id } = await roleNamed(app, "Mostrador");
    const counter = { id, version: 1, name: "Mostrador", description: "", permissions: ["sell.charge"] };
    expect((await save(app, counter)).status).toBe(200);
    expect((await save(app, { ...counter, id: null, version: 0, name: "Nuevo" })).status).toBe(200);
    expect(told()).toEqual(["other"]);
  });

  it("ADR-0028 §6: repeated with the same Idempotency-Key, it is done once", async () => {
    const app = await testApp();
    const edit = { id: null, version: 0, name: "Caja", description: "", permissions: [] };
    const key = { "Idempotency-Key": "new-role" };
    const first = await (await save(app, edit, key)).json();
    expect(await (await save(app, edit, key)).json()).toEqual(first);
    expect((await app.db.selectFrom("role").select("id").where("name", "=", "Caja").execute()).length).toBe(
      1,
    );
  });

  it("ADR-0047 §2: a common role someone with Administrador holds changes or goes only with «Roles de un Administrador», after confirming", async () => {
    const app = await testApp();
    await addPerson(app, { id: "other", roles: ["admin", commonIds.roles.counter] });
    const counter = await roleNamed(app, "Mostrador");
    const fewer = { ...counter, permissions: [] };
    await holdOnly(app, ["roles.manage"]);
    const refused = await save(app, fewer);
    expect(refused.status).toBe(403);
    expect(await refused.json()).toMatchObject({ code: "no_permission", permission: "fixed.rolesOfAdmin" });
    const deleted = await app.request("/api/roles/delete", postJson({ id: counter.id, version: 1 }));
    expect(await deleted.json()).toMatchObject({ permission: "fixed.rolesOfAdmin" });
    await holdOnlySuperAdmin(app);
    await app.db
      .insertInto("user_role")
      .values({ user_id: app.userId, role_id: commonIds.roles.business })
      .execute();
    await app.db.insertInto("user_role").values({ user_id: app.userId, role_id: "admin" }).execute();
    expect(await (await save(app, fewer)).json()).toMatchObject({ code: "confirm_needed" });
    await confirmedNow(app);
    expect((await save(app, fewer)).status).toBe(200);
  });
});
