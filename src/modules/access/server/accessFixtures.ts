// The module's tests on their own (ADR-0047 §1): an in-memory SQLite database with only the module's migrations,
// and an invented host (a notes app) with its catalogue, its fixed roles «owner» (exclusive-only, like a
// SuperAdministrador) and «boss» (like an Administrador), and its rules.
import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect, sql } from "kysely";
import { Migrator } from "kysely/migration";
import { expect } from "vitest";
import { buildCatalog } from "../shared/buildCatalog";
import type { PermissionDeclaration } from "../shared/types";
import { AccessError } from "./accessError";
import type { AccessSetup, Actor } from "./accessSetup";
import type { AccessWrite } from "./accessWrite";
import { createFixedRoles } from "./createFixedRoles";
import { defaultAccessLimits } from "./defaultAccessLimits";
import type { AccessMigration, AccessTables } from "./tables";

const migrations = import.meta.glob<AccessMigration>("../migrations/*.ts", { eager: true });

const declare = (id: string, needs: string[] = [], exclusive = false): PermissionDeclaration => ({
  id,
  group: id.split(".")[0] as string,
  name: id,
  explanation: `Lets you ${id}.`,
  needs,
  ...(exclusive ? { exclusive: true, confirm: true } : {}),
});

export const testDeclarations: PermissionDeclaration[] = [
  declare("notes.view"),
  declare("notes.edit", ["notes.view"]),
  declare("notes.publish", ["notes.edit"]),
  { ...declare("pay.view"), isReserved: true },
  declare("people.manage"),
  declare("people.roles"),
  declare("people.rolesSelf"),
  declare("roles.manage"),
  declare("fixed.giveOwner", [], true),
  declare("fixed.giveBoss", [], true),
  declare("fixed.rolesOfBoss", [], true),
  declare("fixed.editBoss", [], true),
  declare("fixed.removeAccount", [], true),
];

export const testSetup = (declarations = testDeclarations): AccessSetup => ({
  catalog: buildCatalog(declarations),
  fixedRoles: [
    {
      id: "owner",
      name: "Owner",
      givePermission: "fixed.giveOwner",
      editPermission: null,
      isExclusiveOnly: true,
      cannotRemoveFromSelf: true,
      initialPermissions: [],
    },
    {
      id: "boss",
      name: "Boss",
      givePermission: "fixed.giveBoss",
      editPermission: "fixed.editBoss",
      isExclusiveOnly: false,
      cannotRemoveFromSelf: false,
      initialPermissions: ["people.manage", "roles.manage", "people.roles", "people.rolesSelf"],
    },
  ],
  rules: {
    manageRoles: "roles.manage",
    giveOwnRoles: "people.rolesSelf",
    giveRolesOfHolder: { roleId: "boss", permission: "fixed.rolesOfBoss" },
    giveRoles: "people.roles",
    removeAccount: "people.manage",
    removeFixedAccount: "fixed.removeAccount",
  },
  limits: defaultAccessLimits,
});

// non-portable: SQLite's STRICT, as the host's migrator passes it (PostgreSQL passes nothing).
export const accessTestDb = async (setup = testSetup()): Promise<Kysely<AccessTables>> => {
  const db = new Kysely<AccessTables>({ dialect: new SqliteDialect({ database: new Sqlite(":memory:") }) });
  await sql`pragma foreign_keys = on`.execute(db);
  const provider = {
    getMigrations: async () =>
      Object.fromEntries(
        Object.entries(migrations).map(([path, { up }]) => [
          path,
          { up: (to: Kysely<unknown>) => up(to, sql`strict`) },
        ]),
      ),
  };
  const { error } = await new Migrator({ db, provider }).migrateToLatest();
  expect(error).toBeUndefined();
  await createFixedRoles(db, { fixedRoles: setup.fixedRoles, now: "2026-12-19T12:00:00.000Z" });
  return db;
};

export const actor = (userId: string, permissions: string[]): Actor => ({
  userId,
  permissions: new Set(permissions),
});

// Makes the database say what the actor holds, as the host's guard read it (the module reads who acts again): their
// common permissions in a role of their own («as-<user>», replaced on each call), and the exclusive-only «owner» if
// any is exclusive.
export const holdAsActor = async (
  db: Kysely<AccessTables>,
  { userId, permissions }: Actor,
): Promise<void> => {
  const { exclusive } = testSetup().catalog;
  const common = [...permissions].filter((id) => !exclusive.has(id));
  const own = `as-${userId}`;
  await db.deleteFrom("user_role").where("role_id", "=", own).execute();
  await db.deleteFrom("role_permission").where("role_id", "=", own).execute();
  await db.deleteFrom("role").where("id", "=", own).execute();
  await addTestRole(db, own, common);
  const roles = [own, ...(common.length < permissions.size ? ["owner"] : [])];
  await db
    .insertInto("user_role")
    .values(roles.map((role_id) => ({ user_id: userId, role_id })))
    .onConflict((conflict) => conflict.doNothing())
    .execute();
};

// Runs an operation that writes inside a transaction, as the host does, by someone who holds what they act with.
export const inWrite = async <T>(
  db: Kysely<AccessTables>,
  who: Actor,
  operation: (write: AccessWrite) => Promise<T>,
): Promise<T> => {
  await holdAsActor(db, who);
  return db.transaction().execute((trx) => operation({ db: trx, setup: testSetup(), actor: who }));
};

export const giveDirect = async (
  db: Kysely<AccessTables>,
  userId: string,
  roleIds: string[],
): Promise<void> => {
  await db
    .insertInto("user_role")
    .values(roleIds.map((role_id) => ({ user_id: userId, role_id })))
    .execute();
};

// A common role stored directly, at version 1.
export const addTestRole = async (db: Kysely<AccessTables>, id: string, ids: string[]): Promise<void> => {
  await db
    .insertInto("role")
    .values({
      id,
      name: id,
      name_key: id,
      description: "",
      version: 1,
      created_at: "2026-12-19T12:00:00.000Z",
    })
    .execute();
  if (ids.length === 0) return;
  await db
    .insertInto("role_permission")
    .values(ids.map((permission) => ({ role_id: id, permission })))
    .execute();
};

// What an operation refused with: its status and body; fails the test when it did not refuse.
export const refusal = async (operation: Promise<unknown>): Promise<unknown> => {
  const error = await operation.catch((thrown: unknown) => thrown);
  expect(error).toBeInstanceOf(AccessError);
  const { status, refusal: body } = error as AccessError;
  return { status, ...body };
};
