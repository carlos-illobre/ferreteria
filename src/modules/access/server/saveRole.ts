// Creates or changes a role (RF-US-16, RF-US-26, RF-US-27, ADR-0047 §2). A change applies only if the role is still
// at the version the screen opened (409 role_changed); its permissions are then replaced. The name never repeats,
// whatever its case or accents (409 role_name_taken), and the system holds at most limits.roles roles. Adding a
// permission one does not hold asks for more (requireDelegable), and one marked provenGiving, to a role somebody has, for a
// recent proof (requireProof). Who acts is read inside the write's transaction (currentActor).
import type { RoleDraft } from "../shared/roleSchemas";
import { AccessError } from "./accessError";
import type { AccessWrite } from "./accessWrite";
import { authorizeRoleChange } from "./authorizeRoleChange";
import { checkRolePermissions } from "./checkRolePermissions";
import { currentActor, type CurrentActor } from "./currentActor";
import { holdersOf } from "./holdersOf";
import { requireDelegable } from "./requireDelegable";
import { requireProof } from "./requireProof";
import { roleNameKey } from "./roleNameKey";
import { rolePermissions } from "./rolePermissions";
import { storedRole, type StoredRole } from "./storedRole";

// The id and instant of a new role, made by the host (its UUIDs, its clock); unused when changing one.
export interface NewRoleStamp {
  id: string;
  createdAt: string;
}

export interface SavedRole {
  id: string;
  version: number;
  // Who holds it: the users the change reaches.
  userIds: string[];
}

const checkNameFree = async ({ db }: AccessWrite, nameKey: string, id: string | null): Promise<void> => {
  const other = await db
    .selectFrom("role")
    .select("id")
    .where("name_key", "=", nameKey)
    .$if(id !== null, (query) => query.where("id", "!=", id as string))
    .executeTakeFirst();
  if (other !== undefined)
    throw new AccessError(409, { code: "role_name_taken", message: "Another role already has that name." });
};

const insertRole = async (write: AccessWrite, draft: RoleDraft, stamp: NewRoleStamp): Promise<SavedRole> => {
  const { count } = await write.db
    .selectFrom("role")
    .select((eb) => eb.fn.countAll<number>().as("count"))
    .executeTakeFirstOrThrow();
  if (Number(count) >= write.setup.limits.roles)
    throw new AccessError(409, {
      code: "too_many_roles",
      message: "The system already has as many roles as it can.",
    });
  const { name, description } = draft;
  await write.db
    .insertInto("role")
    .values({
      id: stamp.id,
      name,
      name_key: roleNameKey(name),
      description,
      version: 1,
      created_at: stamp.createdAt,
    })
    .execute();
  return { id: stamp.id, version: 1, userIds: [] };
};

// Conditioned on the version read by the screen (ADR-0022 §5): 0 rows touched means someone changed it first.
const updateRole = async (write: AccessWrite, draft: RoleDraft, id: string): Promise<SavedRole> => {
  const { name, description, version } = draft;
  const { numUpdatedRows } = await write.db
    .updateTable("role")
    .set((eb) => ({ name, name_key: roleNameKey(name), description, version: eb("version", "+", 1) }))
    .where("id", "=", id)
    .where("version", "=", version)
    .executeTakeFirstOrThrow();
  if (numUpdatedRows === 0n)
    throw new AccessError(409, {
      code: "role_changed",
      message: "Someone changed this role while it was being edited.",
    });
  return { id, version: version + 1, userIds: await holdersOf(write.db, id) };
};

const replacePermissions = async (
  { db }: AccessWrite,
  roleId: string,
  ids: readonly string[],
): Promise<void> => {
  await db.deleteFrom("role_permission").where("role_id", "=", roleId).execute();
  if (ids.length === 0) return;
  await db
    .insertInto("role_permission")
    .values([...new Set(ids)].map((permission) => ({ role_id: roleId, permission })))
    .execute();
};

// Whether this actor may save this draft over what is stored: who may change it, what it may hold, what it adds.
const authorize = async (
  { db, setup }: AccessWrite,
  actor: CurrentActor,
  { stored, draft }: { stored: StoredRole | null; draft: RoleDraft },
): Promise<void> => {
  const before = stored === null ? new Set<string>() : await rolePermissions(db, setup, stored.id);
  authorizeRoleChange(setup, actor, { stored, before, draft });
  checkRolePermissions(setup.catalog, draft.permissions);
  const added = draft.permissions.filter((id) => !before.has(id));
  requireDelegable(setup, actor, added);
  if (stored !== null && (await holdersOf(db, stored.id)).length > 0) requireProof(setup, actor, added);
};

export const saveRole = async (
  write: AccessWrite,
  draft: RoleDraft,
  stamp: NewRoleStamp,
): Promise<SavedRole> => {
  const { db, setup } = write;
  const actor = await currentActor(db, setup, write.actor);
  const stored = draft.id === null ? null : await storedRole(db, draft.id);
  await authorize(write, actor, { stored, draft });
  await checkNameFree(write, roleNameKey(draft.name), draft.id);
  const saved =
    stored === null ? await insertRole(write, draft, stamp) : await updateRole(write, draft, stored.id);
  await replacePermissions(write, saved.id, draft.permissions);
  return saved;
};
