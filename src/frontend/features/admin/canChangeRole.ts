// RF-US-18 RF-US-22 (ADR-0047 §2, §5): whether the signed-in person may give or take this role to this person; the
// role they may not change is not drawn. The permission is the one the server asks for (the access module's
// givingPermission, with the rules of backend/app/access.ts): a fixed role, its own; a common one, by whom it is for:
// oneself, someone with Administrador, anyone else. A role the person does not have yet is offered only if the one
// signed in holds everything it grants (canGive): taking one away is never limited.
import { canDo } from "@domain/Access/canDo";
import { canGive } from "@domain/Access/canGive";
import type { PermissionId } from "@modules/access/shared/types";
import type { AuthorizedUser } from "@shared/admin/types";
import type { FixedRoleKey, RoleChoice } from "@shared/roles/types";
import { isFixedRole } from "./isFixedRole";

const givingFixed: Record<FixedRoleKey, PermissionId> = {
  superAdmin: "fixed.giveSuperAdmin",
  admin: "fixed.giveAdmin",
};

const givingPermission = (user: AuthorizedUser, roleId: string): PermissionId => {
  if (isFixedRole(roleId)) return givingFixed[roleId];
  if (user.isYou) return "users.rolesSelf";
  return user.roles?.includes("admin") ? "fixed.rolesOfAdmin" : "users.roles";
};

export const canChangeRole = (user: AuthorizedUser, role: RoleChoice): boolean =>
  canDo(givingPermission(user, role.id)) && (user.roles?.includes(role.id) || canGive(role.permissions));
