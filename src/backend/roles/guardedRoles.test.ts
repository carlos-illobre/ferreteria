// RF-US-17 RF-US-18 RF-US-20 (ADR-0064): the permissions to manage people and roles go in or out of a role only by a SuperAdministrador, and
// a role with any of them is given, taken, changed or deleted only by one: by no request of an Administrador's own, also
// having just confirmed who they are. A role that had them from before keeps them.
import { beforeEach, describe, expect, it } from "vitest";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { addPerson } from "@backend/app/roleFixtures";
import type { TestApp } from "@backend/app/testApp";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { give, holdersOf, holding, ME, post, save, storeRole, take } from "./roleAsks";
import { listedRoles, roleNamed } from "./rolesFixtures";

const guarded = [...permissionCatalog.guarded];
const NO = [403, "no_permission"];
const OK = [200, undefined];

let app: TestApp;
const as = async (...roles: string[]): Promise<void> => {
  app = await holding(roles);
  await confirmedNow(app);
};
const stored = async (): Promise<unknown> =>
  app.db.selectFrom("role_permission").selectAll().where("role_id", "=", "cuentas").execute();

it("RF-US-17: they are these four", () => {
  expect(guarded).toEqual(["users.manage", "users.roles", "users.rolesSelf", "roles.manage"]);
});

describe.each(guarded)("an Administrador and a role with %s", (permission) => {
  beforeEach(async () => {
    await as("admin");
    await storeRole(app, "cuentas", ["sell.charge", permission]);
  });

  it("RF-US-17: neither makes one nor puts it in another", async () => {
    expect(await save(app, { permissions: [permission] })).toEqual(NO);
    const { id, version, name } = await roleNamed(app, "Gerente");
    expect(await save(app, { id, version, name, permissions: [permission] })).toEqual(NO);
    expect((await roleNamed(app, "Gerente")).permissions).not.toContain(permission);
  });

  it("RF-US-17: neither renames it, adds to it, takes the permission out nor deletes it", async () => {
    const before = await stored();
    const same = { id: "cuentas", version: 1, name: "cuentas", permissions: ["sell.charge", permission] };
    for (const change of [
      { name: "Otro nombre" },
      { description: "Otra" },
      { permissions: [...same.permissions, "sales.view"] },
      { permissions: ["sell.charge"] },
      { permissions: [] },
    ])
      expect(await save(app, { ...same, ...change })).toEqual(NO);
    expect(await post(app, "/api/roles/delete", { id: "cuentas", version: 1 })).toEqual(NO);
    expect(await stored()).toEqual(before);
  });

  it("RF-US-18: neither gives nor takes it, to others nor to oneself, nor takes the account of who has it", async () => {
    const holder = await addPerson(app, { id: "holder", roles: ["cuentas"] });
    const other = await addPerson(app, { id: "other" });
    for (const email of [other, ME]) expect(await give(app, email, "cuentas")).toEqual(NO);
    expect(await take(app, holder, "cuentas")).toEqual(NO);
    expect(await post(app, "/api/admin/removeUser", { email: holder })).toEqual(NO);
    expect(await holdersOf(app, "cuentas")).toEqual(["holder"]);
    // Any other role, to who has this one, as always.
    const { id } = await roleNamed(app, "Gerente");
    expect(await give(app, holder, id)).toEqual(OK);
    expect(await take(app, holder, id)).toEqual(OK);
  });
});

describe("the SuperAdministrador", () => {
  beforeEach(() => as("superAdmin"));

  it("RF-US-17 RF-US-29: does all of it, once they confirm who they are", async () => {
    const email = await addPerson(app, { id: "other" });
    const all = { name: "cuentas", permissions: guarded };
    await confirmedNow(app, "2026-12-16T14:00:00.000Z");
    expect(await save(app, all)).toEqual([403, "confirm_needed"]);
    await confirmedNow(app);
    expect(await save(app, all)).toEqual(OK);
    const { id } = await roleNamed(app, "cuentas");
    const steps = [
      () => give(app, email, id),
      () => take(app, email, id),
      () => save(app, { ...all, id, version: 1, permissions: ["sell.charge", "users.roles"] }),
      () => post(app, "/api/roles/delete", { id, version: 2 }),
    ];
    for (const step of steps) {
      await confirmedNow(app, "2026-12-16T14:00:00.000Z");
      expect(await step()).toEqual([403, "confirm_needed"]);
      await confirmedNow(app);
      expect(await step()).toEqual(OK);
    }
  });

  it("RF-US-20: takes the account of who has one, and the list says it is guarded", async () => {
    await storeRole(app, "cuentas", ["users.manage"]);
    const email = await addPerson(app, { id: "holder", roles: ["cuentas"] });
    await addPerson(app, { id: "plain" });
    const { users } = (await (await app.request("/api/roles/roles")).json()) as {
      users: { email: string; isGuarded?: boolean }[];
    };
    expect(Object.fromEntries(users.map((one) => [one.email, one.isGuarded]))).toEqual({
      ...{ [ME]: true, [email]: true, "plain@ejemplo.com": undefined },
    });
    expect(await post(app, "/api/admin/removeUser", { email })).toEqual(OK);
  });
});

describe("a role with them from before", () => {
  beforeEach(async () => {
    await as("admin");
    await storeRole(app, "cuentas", ["users.roles", "users.rolesSelf", "roles.manage"]);
    await app.db.deleteFrom("user_role").where("user_id", "=", app.userId).execute();
    await app.db.insertInto("user_role").values({ user_id: app.userId, role_id: "cuentas" }).execute();
  });

  it("RF-US-37: its holder goes on giving the others and making roles, but not this one nor another like it", async () => {
    const email = await addPerson(app, { id: "other" });
    const { id } = await roleNamed(app, "Gerente");
    for (const person of [email, ME]) expect(await give(app, person, id)).toEqual(OK);
    expect(await save(app, { name: "Nuevo", permissions: ["sell.charge"] })).toEqual(OK);
    expect(await save(app, { name: "Igual", permissions: ["users.roles"] })).toEqual(NO);
    expect(await give(app, email, "cuentas")).toEqual(NO);
    expect((await listedRoles(app)).find((one) => one.id === "cuentas")?.permissions).toEqual([
      ...["users.roles", "users.rolesSelf", "roles.manage"],
    ]);
  });
});

describe("two requests at once", () => {
  it("RF-US-27: given while a SuperAdministrador puts one of them in it: never given by who may not", async () => {
    await as("admin", "superAdmin");
    await storeRole(app, "cuentas", ["sell.charge"]);
    const email = await addPerson(app, { id: "other" });
    const change = { id: "cuentas", version: 1, name: "cuentas", permissions: ["users.roles"] };
    const saving = save(app, change);
    await app.db.deleteFrom("user_role").where("role_id", "=", "superAdmin").execute();
    const [saved, given] = await Promise.all([saving, give(app, email, "cuentas")]);
    const isGiven = (await holdersOf(app, "cuentas")).length === 1;
    expect(isGiven).toBe(given[0] === 200);
    // Whole one before the other: with the permission in it already, the Administrador does not give it.
    if (!isGiven) expect([saved, given]).toEqual([OK, NO]);
  });

  it("RF-US-17: two that put one in and take another out: neither passes", async () => {
    await as("admin");
    await storeRole(app, "cuentas", ["users.roles"]);
    const change = { id: "cuentas", version: 1, name: "cuentas" };
    const answers = await Promise.all([
      save(app, { ...change, permissions: [] }),
      save(app, { ...change, permissions: ["roles.manage"] }),
    ]);
    expect(answers).toEqual([NO, NO]);
  });
});
