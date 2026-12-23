// Takes a role from a user (RF-US-18, RF-US-20, ADR-0047 §2), with the permission givingPermission names. The one
// fixed rule: nobody takes a cannotRemoveFromSelf role (the SuperAdministrador) from themselves (403
// own_super_admin), so one always remains. Who acts is read inside the write's transaction (currentActor): two
// SuperAdministradores taking each other's role at once leave one. Idempotent; answers whether anything changed.
import { AccessError } from "./accessError";
import type { AccessWrite } from "./accessWrite";
import { currentActor } from "./currentActor";
import type { UserRole } from "./giveRole";
import { givingPermission } from "./givingPermission";
import { requirePermission } from "./requirePermission";
import { rolesOfUser } from "./rolesOfUser";
import { storedRole } from "./storedRole";

export const takeRole = async (write: AccessWrite, { userId, roleId }: UserRole): Promise<boolean> => {
  const { db, setup } = write;
  const actor = await currentActor(db, setup, write.actor);
  await storedRole(db, roleId);
  const isSelf = userId === actor.userId;
  if (isSelf && setup.fixedRoles.some((fixed) => fixed.id === roleId && fixed.cannotRemoveFromSelf))
    throw new AccessError(403, {
      code: "own_super_admin",
      message: "Nobody takes this role away from themselves.",
    });
  const isForHolder = (await rolesOfUser(db, userId)).includes(setup.rules.giveRolesOfHolder.roleId);
  requirePermission(setup, actor, givingPermission(setup, { roleId, isSelf, isForHolder }));
  const { numDeletedRows } = await db
    .deleteFrom("user_role")
    .where("user_id", "=", userId)
    .where("role_id", "=", roleId)
    .executeTakeFirstOrThrow();
  return numDeletedRows > 0n;
};
