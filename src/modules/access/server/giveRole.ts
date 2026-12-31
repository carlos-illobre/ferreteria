// Gives a role to a user (RF-US-18, RF-US-26, ADR-0047 §2), with the permission givingPermission names. One role
// per call and idempotent, so two people doing it at once never undo each other (RF-US-27). A user holds at most
// limits.rolesPerUser roles (409 too_many_user_roles). A role may be given without holding
// what it grants (ADR-0064); one that grants something provenGiving asks for a recent proof too (requireProof). Who acts is read inside the write's transaction (currentActor). Answers
// whether anything changed.
import { AccessError } from "./accessError";
import type { AccessWrite } from "./accessWrite";
import { currentActor } from "./currentActor";
import { givingPermission } from "./givingPermission";
import { requirePermission } from "./requirePermission";
import { requireProof } from "./requireProof";
import { rolePermissions } from "./rolePermissions";
import { rolesOfUser } from "./rolesOfUser";
import { storedRole } from "./storedRole";

export interface UserRole {
  userId: string;
  roleId: string;
}

export const giveRole = async (write: AccessWrite, { userId, roleId }: UserRole): Promise<boolean> => {
  const { db, setup } = write;
  const actor = await currentActor(db, setup, write.actor);
  await storedRole(db, roleId);
  const held = await rolesOfUser(db, userId);
  const grants = await rolePermissions(db, setup, roleId);
  const isSelf = userId === actor.userId;
  requirePermission(setup, actor, givingPermission(setup, { roleId, grants, isSelf }));
  if (held.includes(roleId)) return false;
  requireProof(setup, actor, grants);
  if (held.length >= setup.limits.rolesPerUser)
    throw new AccessError(409, {
      code: "too_many_user_roles",
      message: "That person already has as many roles as they can.",
    });
  await db
    .insertInto("user_role")
    .values({ user_id: userId, role_id: roleId })
    .onConflict((conflict) => conflict.doNothing())
    .execute();
  return true;
};
