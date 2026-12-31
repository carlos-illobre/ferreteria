// Deleting a role (CU-19 RF-US-16, RF-US-24, RF-US-25, RF-US-27; ADR-0047 §2): whoever held it loses it and is told;
// a fixed role is never deleted; a role someone else changed meanwhile is not; only with «Roles».
import { afterEach, describe, expect, it, vi } from "vitest";
import { holdOnly } from "@backend/app/permissionFixtures";
import { postJson } from "@backend/app/postJson";
import { testApp, type TestApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";
import { addPerson, holdOnlySuperAdmin, toldUsers } from "@backend/app/roleFixtures";
import { holdersOf } from "./roleAsks";
import { listedRoles } from "./rolesFixtures";

const counter = commonIds.roles.counter;
// At version 1, as the screen read it; key: the Idempotency-Key, else a new one.
const remove = async (app: TestApp, id: string, key?: string): Promise<Response> => {
  const people = (await holdersOf(app, id)).length;
  const headers = key ? { "Idempotency-Key": key } : {};
  return app.request("/api/roles/delete", postJson({ id, version: 1, people, holders: null }, headers));
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("POST /api/roles/delete", () => {
  it("RF-US-25, RF-US-24: the role goes, whoever had it loses it and is told", async () => {
    const app = await testApp();
    await addPerson(app, { id: "other", roles: [counter, commonIds.roles.business] });
    const told = toldUsers();
    const response = await remove(app, counter);
    expect(await response.json()).toEqual({ id: counter });
    expect((await listedRoles(app)).map(({ name }) => name)).not.toContain("Mostrador");
    const held = await app.db
      .selectFrom("user_role")
      .select("role_id")
      .where("user_id", "=", "other")
      .execute();
    expect(held).toEqual([{ role_id: commonIds.roles.business }]);
    expect(told()).toEqual(["other"]);
  });

  it.each(["admin", "superAdmin"])("RF-US-17: the fixed role %s is never deleted: 409", async (id) => {
    const response = await remove(await testApp(), id);
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: "role_fixed" });
  });

  it("RF-US-27: a role someone else changed meanwhile is not deleted: 409", async () => {
    const app = await testApp();
    await app.db.updateTable("role").set({ version: 2 }).where("id", "=", counter).execute();
    const response = await remove(app, counter);
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: "role_changed" });
    expect((await listedRoles(app)).map(({ name }) => name)).toContain("Mostrador");
  });

  it("RF-US-27: one already deleted answers 404", async () => {
    const app = await testApp();
    await remove(app, counter);
    expect((await remove(app, counter)).status).toBe(404);
  });

  it("RF-US-19: without «Roles» nobody deletes one: 403; the SuperAdministrador, as an Administrador, does", async () => {
    const app = await testApp();
    await holdOnly(app, ["users.roles", "users.rolesSelf"]);
    expect((await remove(app, counter)).status).toBe(403);
    await holdOnlySuperAdmin(app);
    expect((await remove(app, counter)).status).toBe(200);
  });

  it("RF-US-25 RF-US-27: somebody got the role after the screen said who loses it: 409, and nobody loses it", async () => {
    const app = await testApp();
    const seen = postJson({ id: counter, version: 1, people: 0, holders: [] });
    await addPerson(app, { id: "other", roles: [counter] });
    const response = await app.request("/api/roles/delete", seen);
    expect([response.status, await response.json()]).toMatchObject([409, { code: "role_changed" }]);
    expect((await listedRoles(app)).map(({ name }) => name)).toContain("Mostrador");
  });

  it("RF-US-25: another person has it than the window named, as many: 409; the ones it named: it goes", async () => {
    const app = await testApp();
    await app.db.deleteFrom("user_role").where("role_id", "=", counter).execute();
    const named = await addPerson(app, { id: "named", roles: [counter] });
    const later = await addPerson(app, { id: "later" });
    const seen = { id: counter, version: 1, people: 1, holders: [named] };
    await app.db.updateTable("user_role").set({ user_id: "later" }).where("user_id", "=", "named").execute();
    expect((await app.request("/api/roles/delete", postJson(seen))).status).toBe(409);
    const nobodys = { ...seen, holders: ["nadie@ejemplo.com"] };
    expect((await app.request("/api/roles/delete", postJson(nobodys))).status).toBe(409);
    expect(await holdersOf(app, counter)).toEqual(["later"]);
    const now = { ...seen, holders: [later] };
    expect((await app.request("/api/roles/delete", postJson(now))).status).toBe(200);
  });

  it("RF-US-25: a request that does not say who loses it is not taken: 400", async () => {
    const app = await testApp();
    for (const body of [
      { id: counter, version: 1 },
      { id: counter, version: 1, people: 0 },
    ])
      expect((await app.request("/api/roles/delete", postJson(body))).status).toBe(400);
  });

  it("ADR-0028 §6: repeated with the same Idempotency-Key, it is done once", async () => {
    const app = await testApp();
    expect((await remove(app, counter, "delete-counter")).status).toBe(200);
    expect((await remove(app, counter, "delete-counter")).status).toBe(200);
  });
});
