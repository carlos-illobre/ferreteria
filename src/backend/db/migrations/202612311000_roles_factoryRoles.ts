// RF-US-37 (ADR-0064): the roles that come with the installation, and what the change of permissions gives to who was
// already in, once: from then on the roles are the people's, and a deleted one does not come back.
// - «Parámetros» split in two: whoever had it (params.edit) gets the business's too, so nobody loses anything.
// - The Administrador gets what it comes with now and did not before: the business's anomalies and the suggestions. Never what somebody
//   took away from it.
// - Encargado, Gerente, Contador and RRHH are made; not one whose name a role already has, which stays as it is.
// - Whoever could give roles gives any other now (RF-US-32): the SuperAdministradores are told which roles made by people have it.
// Nothing is taken from anyone, and no row is deleted.
import type { Kysely } from "kysely";
import { newId } from "@backend/app/newId";
import { roleNameKey } from "@modules/access/server/roleNameKey";
import type { AccessTables } from "@modules/access/server/tables";
import type { NoticesTables } from "@modules/notices/server/tables";
import { businessRoles } from "@shared/roles/factoryRoles";

type Access = Kysely<AccessTables>;
type Told = Kysely<AccessTables & NoticesTables>;

// A page of Roles left open does not save the old list over it (RF-US-27): only when it changed.
const add = async (db: Access, roleId: string, ids: readonly string[]): Promise<void> => {
  const { numInsertedOrUpdatedRows } = await db
    .insertInto("role_permission")
    .values(ids.map((permission) => ({ role_id: roleId, permission })))
    .onConflict((conflict) => conflict.doNothing())
    .executeTakeFirstOrThrow();
  if (!numInsertedOrUpdatedRows) return;
  await db
    .updateTable("role")
    .set((eb) => ({ version: eb("version", "+", 1) }))
    .where("id", "=", roleId)
    .execute();
};

const keepWhatTheyHad = async (db: Access): Promise<void> => {
  const holders = await db
    .selectFrom("role_permission")
    .select("role_id")
    .where("permission", "=", "params.edit")
    .execute();
  for (const { role_id } of holders) await add(db, role_id, ["params.business"]);
  const admin = await db.selectFrom("role").select("id").where("id", "=", "admin").executeTakeFirst();
  if (admin) await add(db, admin.id, ["anomalies.view", "anomalies.resolve", "feedback.manage"]);
};

// RF-US-17: the ones to manage people and roles, as they were called then.
const managing = ["users.manage", "users.roles", "users.rolesSelf", "roles.manage"];

const tellWhoManages = async (db: Told): Promise<void> => {
  const roles = await db
    .selectFrom("role")
    .select("name")
    .where("id", "not in", ["superAdmin", "admin"])
    .where("id", "in", (of) =>
      of.selectFrom("role_permission").select("role_id").where("permission", "in", managing),
    )
    .orderBy("name_key")
    .execute();
  if (!roles.length) return;
  const now = new Date();
  const params = JSON.stringify({ roles: roles.map(({ name }) => name) });
  await db
    .insertInto("permission_notice")
    .values({ id: newId(now), kind: "guardedRoles", params, created_at: now.toISOString() })
    .execute();
};

const makeFactoryRoles = async (db: Access): Promise<void> => {
  const now = new Date();
  for (const { name, description, permissions } of businessRoles) {
    const id = newId(now);
    const { numInsertedOrUpdatedRows } = await db
      .insertInto("role")
      .values({
        id,
        name,
        name_key: roleNameKey(name),
        description,
        version: 1,
        created_at: now.toISOString(),
      })
      .onConflict((conflict) => conflict.column("name_key").doNothing())
      .executeTakeFirstOrThrow();
    if (!numInsertedOrUpdatedRows) continue;
    await db
      .insertInto("role_permission")
      .values(permissions.map((permission) => ({ role_id: id, permission })))
      .execute();
  }
};

export const up = async (db: Kysely<unknown>): Promise<void> => {
  const access = db as Access;
  // A new installation has nobody yet: its Administrador was just made as it comes.
  const holder = await access.selectFrom("user_role").select("user_id").executeTakeFirst();
  if (holder) {
    await keepWhatTheyHad(access);
    await tellWhoManages(db as Told);
  }
  await makeFactoryRoles(access);
};
