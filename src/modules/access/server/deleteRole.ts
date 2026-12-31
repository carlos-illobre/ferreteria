// Deletes a common role (RF-US-16, RF-US-25, RF-US-27, ADR-0047 §2): asks for the rules' manageRoles (and manageGuarded, one with a guarded permission), never a
// fixed role (409 role_fixed), and only at the version the screen saw (409 role_changed). Whoever held it loses
// it in the same transaction; they are returned, since the change reaches them. With
// other people than the screen said lose it, how many or which ones, it is refused too (409 role_changed): nobody loses a role without being named first. Who
// acts is read inside that transaction (currentActor).
import type { RoleDeletion } from "../shared/roleSchemas";
import { AccessError } from "./accessError";
import type { AccessWrite } from "./accessWrite";
import { requireCommonRole } from "./authorizeRoleChange";
import { currentActor } from "./currentActor";
import { holdersOf } from "./holdersOf";
import { roleFixed } from "./roleFixed";
import { rolePermissions } from "./rolePermissions";
import { storedRole } from "./storedRole";

export interface DeletedRole {
  userIds: string[];
}

const roleChanged = (): AccessError =>
  new AccessError(409, {
    code: "role_changed",
    message: "Someone changed this role, or who has it, while it was being looked at.",
  });

const isAsSaid = (
  userIds: readonly string[],
  { people, holders }: Pick<RoleDeletion, "people" | "holders">,
): boolean => {
  const said = holders === null ? null : new Set(holders);
  return (
    people === userIds.length && (!said || (said.size === people && userIds.every((id) => said.has(id))))
  );
};

export const deleteRole = async (
  write: AccessWrite,
  { id, version, people, holders }: RoleDeletion,
): Promise<DeletedRole> => {
  const { db, setup } = write;
  await storedRole(db, id);
  if (setup.fixedRoles.some((fixed) => fixed.id === id)) throw roleFixed();
  const actor = await currentActor(db, setup, write.actor);
  requireCommonRole(setup, actor, await rolePermissions(db, setup, id));
  const userIds = await holdersOf(db, id);
  if (!isAsSaid(userIds, { people, holders })) throw roleChanged();
  await db.deleteFrom("role_permission").where("role_id", "=", id).execute();
  await db.deleteFrom("user_role").where("role_id", "=", id).execute();
  // Conditioned on the version seen: a throw here rolls the two deletes above back with the host's transaction.
  const { numDeletedRows } = await db
    .deleteFrom("role")
    .where("id", "=", id)
    .where("version", "=", version)
    .executeTakeFirstOrThrow();
  if (numDeletedRows === 0n) throw roleChanged();
  return { userIds };
};
