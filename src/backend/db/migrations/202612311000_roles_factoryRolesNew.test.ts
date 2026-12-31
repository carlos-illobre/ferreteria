// RF-US-17 RF-US-37 (ADR-0064): the roles a new installation comes with; and, in one that was already in use, what it says and what it
// does not give back.
import { describe, expect, it } from "vitest";
import { accessSetup } from "@backend/app/access";
import { permissionsOf } from "@modules/access/server/permissionsOf";
import { administratorPermissions, businessRoles } from "@shared/roles/factoryRoles";
import { noticesOf } from "@backend/app/noticesOf";
import { openDatabase } from "../dialect";
import { migrate } from "../migrate";
import { migrationFiles } from "../migrationFiles";

const may = (db: ReturnType<typeof openDatabase>, id: string): Promise<Set<string>> =>
  permissionsOf(db, id, accessSetup);

it("RF-US-37: a new installation has the four, and its Administrador only the system's parameters", async () => {
  const db = openDatabase(":memory:");
  await migrate(db, migrationFiles);
  await db.insertInto("user_role").values({ user_id: "first", role_id: "admin" }).execute();
  expect(await may(db, "first")).toEqual(new Set(administratorPermissions));
  for (const { name: roleName, permissions } of businessRoles) {
    const { id } = await db
      .selectFrom("role")
      .select("id")
      .where("name", "=", roleName)
      .executeTakeFirstOrThrow();
    await db.insertInto("user_role").values({ user_id: roleName, role_id: id }).execute();
    expect(await may(db, roleName)).toEqual(new Set(permissions));
  }
});

describe("one already in use", () => {
  const migration = "202612311000_roles_factoryRoles";
  const before = Object.fromEntries(Object.entries(migrationFiles).filter(([file]) => file < migration));
  const older = async (): Promise<ReturnType<typeof openDatabase>> => {
    const db = openDatabase(":memory:");
    await migrate(db, before);
    await db.insertInto("user_role").values({ user_id: "boss", role_id: "admin" }).execute();
    return db;
  };
  const addRole = async (db: ReturnType<typeof openDatabase>, name: string, ids: string[]): Promise<void> => {
    const role = { id: name, name, name_key: name.toLowerCase(), description: "", version: 1 };
    await db
      .insertInto("role")
      .values({ ...role, created_at: "2026-12-20T12:00:00.000Z" })
      .execute();
    await db
      .insertInto("role_permission")
      .values(ids.map((permission) => ({ role_id: name, permission })))
      .execute();
  };
  const told = async (db: ReturnType<typeof openDatabase>, permissions: string[]): Promise<string[]> =>
    (await noticesOf(db, { permissions: new Set(permissions), now: new Date(), places: ["users"] })).map(
      ({ text }) => text,
    );

  it("RF-US-17: what a SuperAdministrador took away from the Administrador does not come back", async () => {
    const db = await older();
    await db
      .deleteFrom("role_permission")
      .where("role_id", "=", "admin")
      .where("permission", "=", "anomalies.errors")
      .execute();
    await migrate(db, migrationFiles);
    const now = await may(db, "boss");
    expect(now.has("anomalies.errors")).toBe(false);
    expect(["anomalies.view", "anomalies.resolve", "feedback.manage"].every((id) => now.has(id))).toBe(true);
  });

  it("RF-US-17: the SuperAdministradores, and nobody else, are told which roles made by people manage people or roles", async () => {
    const db = await older();
    await addRole(db, "Socia", ["sell.charge", "users.rolesSelf"]);
    await addRole(db, "Cuentas", ["users.manage", "users.roles"]);
    await addRole(db, "Ventas", ["sell.charge"]);
    await migrate(db, migrationFiles);
    const [text = ""] = await told(db, ["fixed.giveSuperAdmin"]);
    expect(text).toContain("Estos roles administran personas o roles: «Cuentas», «Socia».");
    expect(await told(db, [...administratorPermissions])).toEqual([]);
    const none = await older();
    await addRole(none, "Cuentas", ["users.manage"]);
    await migrate(none, migrationFiles);
    expect((await told(none, ["fixed.giveSuperAdmin"]))[0]).toContain("Este rol administra");
  });

  it("RF-US-17: without any, or in a new installation, nothing is said", async () => {
    const db = await older();
    await addRole(db, "Ventas", ["sell.charge"]);
    await migrate(db, migrationFiles);
    expect(await told(db, ["fixed.giveSuperAdmin"])).toEqual([]);
  });
});
