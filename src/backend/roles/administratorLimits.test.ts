// RF-US-17 RF-US-18 RF-US-20 RF-US-32 (ADR-0064): what somebody with the Administrador alone may do with the roles and what
// not: never Administrador nor SuperAdministrador, by any way: editing, renaming, deleting, giving, taking, through a role
// made for it, by a request of their own, or by two at once.
import { describe, expect, it } from "vitest";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { postJson } from "@backend/app/postJson";
import { addPerson } from "@backend/app/roleFixtures";
import { testApp, type TestApp } from "@backend/app/testApp";
import { administratorPermissions } from "@shared/roles/factoryRoles";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { listedRoles, roleNamed } from "./rolesFixtures";

const ME = "user@example.com";

// Signed in with the Administrador and nothing else, having just confirmed who acts: the most they could ever do.
const administrator = async (): Promise<TestApp> => {
  const app = await testApp();
  await app.db.deleteFrom("user_role").where("user_id", "=", app.userId).execute();
  await app.db.insertInto("user_role").values({ user_id: app.userId, role_id: "admin" }).execute();
  await confirmedNow(app);
  return app;
};

const post = async (app: TestApp, path: string, body: unknown): Promise<[number, string | undefined]> => {
  const response = await app.request(path, postJson(body));
  return [response.status, ((await response.json()) as { code?: string }).code];
};
const save = (app: TestApp, edit: object): Promise<[number, string | undefined]> =>
  post(app, "/api/roles/save", {
    ...{ id: null, version: 0, name: "Otro", description: "", permissions: [] },
    ...edit,
  });
const give = (app: TestApp, email: string, roleId: string): Promise<[number, string | undefined]> =>
  post(app, "/api/admin/giveRole", { email, roleId });
const take = (app: TestApp, email: string, roleId: string): Promise<[number, string | undefined]> =>
  post(app, "/api/admin/takeRole", { email, roleId });
const holdersOf = async (app: TestApp, roleId: string): Promise<string[]> =>
  (await app.db.selectFrom("user_role").select("user_id").where("role_id", "=", roleId).execute()).map(
    ({ user_id }) => user_id,
  );

describe("an Administrador and the roles", () => {
  it("RF-US-32 RF-RS-45: makes, gives to others and to oneself, changes and deletes any other, also with the salaries", async () => {
    const app = await administrator();
    const email = await addPerson(app, { id: "other" });
    expect((await app.request("/api/payslips/people")).status).toBe(403);
    const everything = permissionCatalog.permissions
      .map(({ id }) => id)
      .filter((id) => !permissionCatalog.exclusive.has(id));
    expect(await save(app, { name: "Todo", permissions: everything })).toEqual([200, undefined]);
    const { id } = await roleNamed(app, "Todo");
    expect(await give(app, email, id)).toEqual([200, undefined]);
    expect(await give(app, ME, id)).toEqual([200, undefined]);
    expect((await app.request("/api/payslips/people")).status).toBe(200);
    const hr = await roleNamed(app, "RRHH");
    expect(await give(app, ME, hr.id)).toEqual([200, undefined]);
    expect(await take(app, ME, hr.id)).toEqual([200, undefined]);
    expect(await save(app, { ...hr, name: "Personal", permissions: ["payroll.review"] })).toEqual([
      200,
      undefined,
    ]);
    expect(await post(app, "/api/roles/delete", { id: hr.id, version: 2 })).toEqual([200, undefined]);
  });

  it.each(["admin", "superAdmin"])("RF-US-17: %s is not edited, renamed nor deleted", async (id) => {
    const app = await administrator();
    const before = await listedRoles(app);
    const role = before.find((one) => one.id === id) as (typeof before)[number];
    const same = {
      id,
      version: role.version,
      name: role.name,
      description: "",
      permissions: role.permissions,
    };
    for (const change of [{}, { permissions: [] }, { permissions: ["sell.charge"] }, { name: "Jefe" }])
      expect((await save(app, { ...same, ...change }))[0]).toBeGreaterThanOrEqual(400);
    expect(await post(app, "/api/roles/delete", { id, version: role.version })).toEqual([409, "role_fixed"]);
    expect(await listedRoles(app)).toEqual(before);
  });

  it.each(["admin", "superAdmin"])(
    "RF-US-18: %s is not given nor taken, to others nor to oneself",
    async (id) => {
      const app = await administrator();
      const email = await addPerson(app, { id: "other" });
      await addPerson(app, { id: "holder", roles: ["admin", "superAdmin"] });
      const before = await holdersOf(app, id);
      expect(await give(app, email, id)).toEqual([403, "no_permission"]);
      if (id === "superAdmin") expect(await give(app, ME, id)).toEqual([403, "no_permission"]);
      expect(await take(app, "holder@ejemplo.com", id)).toEqual([403, "no_permission"]);
      expect(await take(app, ME, id)).toEqual([403, id === "admin" ? "no_permission" : "own_super_admin"]);
      expect(await holdersOf(app, id)).toEqual(before);
    },
  );

  it("RF-US-17: no permission of the SuperAdministrador goes into a role of theirs, one by one", async () => {
    const app = await administrator();
    for (const permission of permissionCatalog.exclusive)
      expect(await save(app, { permissions: [permission] })).toEqual([400, "exclusive_permission"]);
    expect(await save(app, { permissions: ["fixed.everything"] })).toEqual([400, "unknown_permission"]);
  });

  it("RF-US-16: a role is not made to look like one of them by its name", async () => {
    const app = await administrator();
    const { id } = await roleNamed(app, "Gerente");
    for (const name of ["Administrador", " administrádor ", "SUPERADMINISTRADOR"])
      expect(await save(app, { id, version: 1, name })).toEqual([409, "role_name_taken"]);
    expect((await save(app, { name: "Admini\u200bstrador" }))[0]).toBe(400);
  });

  it("RF-US-20: nor is the account of somebody with one of them taken away", async () => {
    const app = await administrator();
    const email = await addPerson(app, { id: "holder", roles: ["superAdmin"] });
    expect(await post(app, "/api/admin/removeUser", { email })).toEqual([403, "no_permission"]);
  });

  it("RF-US-20: whose Administrador is being taken at that moment does not give roles with it", async () => {
    const app = await administrator();
    await app.db.insertInto("user_role").values({ user_id: app.userId, role_id: "superAdmin" }).execute();
    const email = await addPerson(app, { id: "other" });
    const { id } = await roleNamed(app, "RRHH");
    await app.db.deleteFrom("user_role").where("role_id", "=", "superAdmin").execute();
    const [gone, given] = await Promise.all([
      app.db.deleteFrom("user_role").where("user_id", "=", app.userId).execute(),
      give(app, email, id),
    ]);
    expect(gone).toHaveLength(1);
    // Either it went in before losing it, whole, or it was refused: never half.
    expect(await holdersOf(app, id)).toEqual(given[0] === 200 ? ["other"] : []);
  });
});

describe("the SuperAdministrador", () => {
  it("RF-US-37: does everything an Administrador does, holding only that role", async () => {
    const app = await testApp();
    await app.db.deleteFrom("user_role").where("user_id", "=", app.userId).execute();
    await app.db.insertInto("user_role").values({ user_id: app.userId, role_id: "superAdmin" }).execute();
    const account = (await (await app.request("/api/login/account")).json()) as { permissions: string[] };
    expect(account.permissions).toEqual(expect.arrayContaining([...administratorPermissions]));
    expect(account.permissions).toEqual(expect.arrayContaining([...permissionCatalog.exclusive]));
    // RF-RS-45: neither sees the salaries by itself.
    expect(account.permissions.filter((id) => id.startsWith("payroll."))).toEqual([]);
  });

  it("RF-US-20: two that take each other's at once leave one", async () => {
    const app = await testApp();
    await confirmedNow(app);
    const other = await addPerson(app, { id: "other", roles: ["superAdmin"] });
    const answers = await Promise.all([take(app, other, "superAdmin"), take(app, ME, "superAdmin")]);
    expect(answers).toContainEqual([403, "own_super_admin"]);
    expect(await holdersOf(app, "superAdmin")).toEqual([app.userId]);
  });
});
