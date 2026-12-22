// Deletes a common role (RF-US-16, RF-US-25, RF-US-27, ADR-0047 §2): asks for the rules' manageRoles, never a
// fixed role (409 role_fixed), and only at the version the screen saw (409 role_changed). Whoever held it loses
// it in the same transaction; they are returned, since the change reaches them. Who acts is read inside that
// transaction (currentActor). One someone with the holder role has asks for that holder's permission too.
import type { RoleDeletion } from "../shared/roleSchemas";
import { AccessError } from "./accessError";
import type { AccessWrite } from "./accessWrite";
import { currentActor } from "./currentActor";
import { holdersOf } from "./holdersOf";
import { requireHolderRoleChange } from "./requireHolderRoleChange";
import { requirePermission } from "./requirePermission";
import { roleFixed } from "./roleFixed";
import { storedRole } from "./storedRole";

export interface DeletedRole {
  userIds: string[];
}

export const deleteRole = async (write: AccessWrite, { id, version }: RoleDeletion): Promise<DeletedRole> => {
  const { db, setup } = write;
  await storedRole(db, id);
  if (setup.fixedRoles.some((fixed) => fixed.id === id)) throw roleFixed();
  const actor = await currentActor(db, setup, write.actor);
  requirePermission(setup, actor, setup.rules.manageRoles);
  await requireHolderRoleChange(db, setup, { actor, roleId: id });
  const userIds = await holdersOf(db, id);
  await db.deleteFrom("role_permission").where("role_id", "=", id).execute();
  await db.deleteFrom("user_role").where("role_id", "=", id).execute();
  // Conditioned on the version seen: a throw here rolls the two deletes above back with the host's transaction.
  const { numDeletedRows } = await db
    .deleteFrom("role")
    .where("id", "=", id)
    .where("version", "=", version)
    .executeTakeFirstOrThrow();
  if (numDeletedRows === 0n)
    throw new AccessError(409, {
      code: "role_changed",
      message: "Someone changed this role while it was being looked at.",
    });
  return { userIds };
};
