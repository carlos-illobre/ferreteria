// «Qué puede hacer» (CU-19 RF-US-38, ADR-0064): what the screen says one person can do is what the server lets them do, for each
// role that comes with the installation and for mixes of them; and only the SuperAdministrador gets it.
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { allow } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { addSession } from "@backend/app/eventsFixtures";
import { holdOnly } from "@backend/app/permissionFixtures";
import { postJson } from "@backend/app/postJson";
import { addPerson, holdOnlySuperAdmin } from "@backend/app/roleFixtures";
import { testApp, type TestApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";
import type { AuthorizedUser } from "@shared/admin/types";
import type { SignedInAccount } from "@shared/login/types";
import { businessRoles } from "@shared/roles/factoryRoles";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import type { UserAccess } from "@shared/userAccess/types";

const { counter, business } = commonIds.roles;
const all = permissionCatalog.permissions.map(({ id }) => id);

const ask = (app: TestApp, id: string, headers: Record<string, string> = {}): Promise<Response> =>
  app.request(`/api/admin/userAccess?id=${encodeURIComponent(id)}`, { headers });
const accessOf = async (app: TestApp, id = "other"): Promise<UserAccess> =>
  (await (await ask(app, id)).json()) as UserAccess;

// A made-up route for each permission, behind the guard every real one starts with.
const doors = new Hono<AppEnv>();
for (const id of all) doors.get(`/${id}`, allow(id), (c) => c.json({ isIn: true }));

// What the server lets the person do, asked as them: which doors open.
const opened = async (app: TestApp, headers: Record<string, string>): Promise<string[]> => {
  const isOpen = await Promise.all(
    all.map(async (id) => (await app.request(`/api/doors/${id}`, { headers })).status === 200),
  );
  return all.filter((_, index) => isOpen[index]);
};

const roleIdOf = async (app: TestApp, name: string): Promise<string> =>
  (await app.db.selectFrom("role").select("id").where("name", "=", name).executeTakeFirstOrThrow()).id;

const factory = businessRoles.map(({ name }) => name);
const mixes: string[][] = [
  [],
  ...["SuperAdministrador", "Administrador", ...factory].map((name) => [name]),
  ["Administrador", "Encargado"],
  ["Gerente", "Contador", "RRHH"],
  ["SuperAdministrador", "RRHH"],
  ["Administrador", "Mostrador", "Contador"],
  ["SuperAdministrador", "Administrador", ...factory, "Mostrador", "Todo el negocio"],
];

describe("what a person can do", () => {
  it.each(mixes.map((names) => [names.join(" + ") || "nobody's role", names] as const))(
    "RF-US-38 RF-US-19: with %s, it is exactly what the server lets them do",
    async (_, names) => {
      const app = await testApp({ routes: { "../doors/routes.ts": { routes: doors } } });
      const roles = await Promise.all(names.map((name) => roleIdOf(app, name)));
      await addPerson(app, { id: "other", roles });
      const theirs = await addSession(app, "computer", "other");
      const { can, roles: held } = await accessOf(app);
      const ids = can.map(({ id }) => id);
      expect(ids).toEqual(await opened(app, theirs));
      const account = (await (
        await app.request("/api/login/account", { headers: theirs })
      ).json()) as SignedInAccount;
      expect(ids).toEqual(account.permissions);
      expect(held.map(({ name }) => name).sort()).toEqual([...names].sort());
      expect(
        can.every(({ roleIds }) => roleIds.length > 0 && roleIds.every((id) => roles.includes(id))),
      ).toBe(true);
    },
  );

  it("RF-US-38: it says every role that gives each thing, the fixed roles first, and their name", async () => {
    const app = await testApp();
    await addPerson(app, {
      ...{ id: "other", name: "Usuario de prueba" },
      roles: [counter, business, "admin"],
    });
    const access = await accessOf(app);
    expect(access.name).toBe("Usuario de prueba");
    expect(access.roles).toEqual([
      { id: "admin", name: "Administrador" },
      { id: counter, name: "Mostrador" },
      { id: business, name: "Todo el negocio" },
    ]);
    expect(access.can.find(({ id }) => id === "sell.charge")?.roleIds).toEqual([business, counter].sort());
    expect(access.can.find(({ id }) => id === "users.roles")?.roleIds).toEqual(["admin"]);
  });

  it("RF-US-19: the answer has only the name, the roles and what they can do", async () => {
    const app = await testApp();
    await addPerson(app, { id: "other", roles: [counter] });
    expect(Object.keys(await accessOf(app)).sort()).toEqual(["can", "name", "roles"]);
  });

  it("RF-US-38: somebody who may no longer sign in, or never could: 404; no id: 400", async () => {
    const app = await testApp();
    await addPerson(app, { id: "other", roles: [counter] });
    await app.db
      .updateTable("authorized_user")
      .set({ removed_at: "2026-12-16T15:00:00.000Z" })
      .where("id", "=", "other")
      .execute();
    expect((await ask(app, "other")).status).toBe(404);
    expect((await ask(app, "nobody")).status).toBe(404);
    expect((await ask(app, "x".repeat(101))).status).toBe(400);
    expect((await app.request("/api/admin/userAccess")).status).toBe(400);
  });
});

describe("who may look", () => {
  it("RF-US-38 RF-US-17: with every other permission together it is refused, also about oneself", async () => {
    const app = await testApp();
    await addPerson(app, { id: "other" });
    await holdOnly(
      app,
      all.filter((id) => !permissionCatalog.exclusive.has(id)),
    );
    for (const one of ["other", app.userId]) {
      const answer = await ask(app, one);
      expect([answer.status, await answer.json()]).toEqual([
        403,
        expect.objectContaining({ code: "no_permission", permission: "users.access" }),
      ]);
    }
  });

  it("RF-US-38: the id it is asked by goes with the people only to whoever may look, also in the answer of a change", async () => {
    const app = await testApp();
    await addPerson(app, { id: "other" });
    const added = await app.request("/api/admin/addUser", postJson({ email: "nuevo@ejemplo.com" }));
    expect((await added.json()) as AuthorizedUser[]).toContainEqual(expect.objectContaining({ id: "other" }));
    const seen = async (): Promise<string> =>
      `${await (await app.request("/api/admin/admin")).text()}${await (await app.request("/api/roles/roles")).text()}`;
    expect(await seen()).toContain(app.userId);
    await holdOnly(
      app,
      all.filter((id) => !permissionCatalog.exclusive.has(id)),
    );
    expect(await seen()).toContain("other@ejemplo.com");
    expect(await seen()).not.toMatch(new RegExp(`${app.userId}|"other"`));
  });

  it("RF-US-24: a session that was looking is refused from the next request once the role is gone", async () => {
    const app = await testApp();
    await addPerson(app, { id: "other" });
    await holdOnlySuperAdmin(app);
    expect((await ask(app, "other")).status).toBe(200);
    await holdOnly(app, ["users.roles"]);
    expect((await ask(app, "other")).status).toBe(403);
  });

  it("RF-AU-03: looking leaves nothing in Actividad", async () => {
    const app = await testApp();
    await addPerson(app, { id: "other", roles: [counter] });
    await accessOf(app);
    expect(await app.db.selectFrom("audit_entry").selectAll().execute()).toEqual([]);
  });
});
