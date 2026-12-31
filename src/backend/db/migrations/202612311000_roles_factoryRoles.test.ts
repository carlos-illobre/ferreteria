// RF-US-37 (ADR-0064) over a database with accounts, as the server had it before: nobody loses anything they could do, the
// roles made by people stay, and going back to the version before finds everything it had.
import type { Kysely } from "kysely";
import { describe, expect, it } from "vitest";
import { accessSetup } from "@backend/app/access";
import { permissionsOf } from "@modules/access/server/permissionsOf";
import { administratorPermissions } from "@shared/roles/factoryRoles";
import { openDatabase } from "../dialect";
import { migrate } from "../migrate";
import { migrationFiles } from "../migrationFiles";
import type { Database } from "../schema";
import { up } from "./202612311000_roles_factoryRoles";

const name = "202612311000_roles_factoryRoles";
const before = Object.fromEntries(Object.entries(migrationFiles).filter(([file]) => file < name));
const at = "2026-12-20T12:00:00.000Z";

type Db = Kysely<Database>;

// The Administrador as it came until then.
const oldAdministrator = [
  ...["anomalies.errors", "params.edit", "users.manage", "users.roles", "users.rolesSelf", "roles.manage"],
];
// Made by people: one with the same name as one that comes now, one with the parameters, one of selling.
const made: Record<string, { name: string; permissions: string[] }> = {
  keeper: { name: "CONTADÓR", permissions: ["payroll.review"] },
  chief: { name: "Jefe", permissions: ["sell.charge", "params.edit", "anomalies.view", "anomalies.resolve"] },
  counter: { name: "Mostrador", permissions: ["sell.charge", "products.view"] },
};
const people: Record<string, string[]> = {
  owner: ["superAdmin", "admin"],
  boss: ["admin"],
  mixed: ["admin", "chief"],
  accountant: ["keeper"],
  seller: ["counter", "chief"],
  nobody: [],
};

const olderDatabase = async (): Promise<Db> => {
  const db = openDatabase(":memory:");
  await migrate(db, before);
  await db.deleteFrom("role_permission").where("role_id", "=", "admin").execute();
  const roles = { ...made, admin: { name: "", permissions: oldAdministrator } };
  for (const [id, { name: roleName, permissions }] of Object.entries(roles)) {
    const keyed = { id, name: roleName, name_key: roleName.toLowerCase().replace("ó", "o") };
    if (id !== "admin")
      await db
        .insertInto("role")
        .values({ ...keyed, description: "", version: 3, created_at: at })
        .execute();
    await db
      .insertInto("role_permission")
      .values(permissions.map((permission) => ({ role_id: id, permission })))
      .execute();
  }
  for (const [id, roleIds] of Object.entries(people)) {
    await db
      .insertInto("authorized_user")
      .values({ id, email: `${id}@ejemplo.com`, created_at: at })
      .execute();
    for (const role_id of roleIds)
      await db.insertInto("user_role").values({ user_id: id, role_id }).execute();
  }
  return db;
};

const grantsIn = async (db: Db): Promise<string[]> =>
  (await db.selectFrom("role_permission").selectAll().execute())
    .map(({ role_id, permission }) => `${role_id} ${permission}`)
    .sort();
const versionsIn = async (db: Db): Promise<Record<string, number>> =>
  Object.fromEntries(
    (await db.selectFrom("role").select(["id", "version"]).execute()).map(({ id, version }) => [id, version]),
  );
const may = async (db: Db, id: string): Promise<Set<string>> => permissionsOf(db, id, accessSetup);
const roleNames = async (db: Db): Promise<string[]> =>
  (await db.selectFrom("role").select("name").execute()).map((role) => role.name).sort();

describe("roles_factoryRoles", () => {
  it("RF-US-37: whoever changed all the parameters still does; nobody loses a permission nor a role", async () => {
    const db = await olderDatabase();
    const old = { grants: await grantsIn(db), held: await db.selectFrom("user_role").selectAll().execute() };
    const could = await Promise.all(Object.keys(people).map(async (id) => [id, await may(db, id)] as const));
    await migrate(db, migrationFiles);
    // Every row is still there: the version before, if it comes back, reads what it had.
    expect(await grantsIn(db)).toEqual(expect.arrayContaining(old.grants));
    expect(await db.selectFrom("user_role").selectAll().execute()).toEqual(old.held);
    for (const [id, permissions] of could) {
      const now = await may(db, id);
      expect([id, [...permissions].filter((one) => !now.has(one))]).toEqual([id, []]);
    }
    for (const id of ["boss", "mixed", "seller"])
      expect((await may(db, id)).has("params.business")).toBe(true);
  });

  it("RF-US-37: the Administrador gets what it comes with now; the roles people made, only the split parameter", async () => {
    const db = await olderDatabase();
    const old = await grantsIn(db);
    await migrate(db, migrationFiles);
    expect(await may(db, "boss")).toEqual(new Set([...administratorPermissions, "params.business"]));
    const added = (await grantsIn(db)).filter((grant) => !old.includes(grant));
    expect(added.filter((grant) => /^(keeper|chief|counter) /.test(grant))).toEqual([
      "chief params.business",
    ]);
    // RF-US-27: a page of Roles left open does not save the old list over it.
    expect(await versionsIn(db)).toMatchObject({ admin: 3, chief: 4, keeper: 3, counter: 3 });
  });

  it("RF-RS-45: nobody gets to see the salaries by it", async () => {
    const db = await olderDatabase();
    await migrate(db, migrationFiles);
    for (const id of Object.keys(people)) {
      const pay = [...(await may(db, id))].filter((one) => one.startsWith("payroll."));
      expect([id, pay]).toEqual([id, id === "accountant" ? ["payroll.review"] : []]);
    }
  });

  it("RF-US-37: makes Encargado, Gerente and RRHH, held by nobody; not Contador, whose name was taken", async () => {
    const db = await olderDatabase();
    await migrate(db, migrationFiles);
    expect(await roleNames(db)).toEqual(
      [
        "SuperAdministrador",
        "Administrador",
        "CONTADÓR",
        "Jefe",
        "Mostrador",
        "Encargado",
        "Gerente",
        "RRHH",
      ].sort(),
    );
    expect(await db.selectFrom("user_role").selectAll().execute()).toHaveLength(
      Object.values(people).flat().length,
    );
  });

  it("RF-US-37: a deleted one does not come back on the next start", async () => {
    const db = await olderDatabase();
    await migrate(db, migrationFiles);
    await db
      .deleteFrom("role_permission")
      .where("role_id", "not in", ["admin", ...Object.keys(made)])
      .execute();
    await db.deleteFrom("role").where("name", "in", ["Encargado", "Gerente", "RRHH"]).execute();
    await migrate(db, migrationFiles);
    expect(await roleNames(db)).toEqual(
      ["SuperAdministrador", "Administrador", "CONTADÓR", "Jefe", "Mostrador"].sort(),
    );
  });

  it("RF-US-37: run again it changes nothing, also without the Administrador's row", async () => {
    const db = await olderDatabase();
    await migrate(db, migrationFiles);
    const once = await grantsIn(db);
    await up(db as unknown as Kysely<unknown>);
    expect(await grantsIn(db)).toEqual(once);
    await db.deleteFrom("user_role").where("role_id", "=", "admin").execute();
    await db.deleteFrom("role_permission").where("role_id", "=", "admin").execute();
    await db.deleteFrom("role").where("id", "=", "admin").execute();
    await up(db as unknown as Kysely<unknown>);
    expect((await grantsIn(db)).filter((grant) => grant.startsWith("admin "))).toEqual([]);
  });
});
