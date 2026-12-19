// Deleting a role (CU-19 RF-US-16, RF-US-24, RF-US-25, RF-US-27; ADR-0047 §2): whoever held it loses it and is told;
// a fixed role is never deleted; a role someone else changed meanwhile is not; only with «Roles».
import { afterEach, describe, expect, it, vi } from "vitest";
import { postJson } from "@backend/app/postJson";
import { testApp, type TestApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";
import { addPerson, holdOnlySuperAdmin, toldUsers } from "@backend/app/roleFixtures";
import { listedRoles } from "./rolesFixtures";

const counter = commonIds.roles.counter;
// At version 1, as the screen read it; key: the Idempotency-Key, else a new one.
const remove = (app: TestApp, id: string, key?: string): Promise<Response> =>
  app.request("/api/roles/delete", postJson({ id, version: 1 }, key ? { "Idempotency-Key": key } : {}));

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

  it("RF-US-19: the SuperAdministrador alone does not delete roles: 403", async () => {
    const app = await testApp();
    await holdOnlySuperAdmin(app);
    expect((await remove(app, counter)).status).toBe(403);
  });

  it("ADR-0028 §6: repeated with the same Idempotency-Key, it is done once", async () => {
    const app = await testApp();
    expect((await remove(app, counter, "delete-counter")).status).toBe(200);
    expect((await remove(app, counter, "delete-counter")).status).toBe(200);
  });
});
