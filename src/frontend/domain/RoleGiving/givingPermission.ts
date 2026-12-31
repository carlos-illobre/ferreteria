// RF-US-18 RF-US-22 RF-US-29 (ADR-0064): the permission the server asks for to give or take this role to this person (the
// access module's givingPermission): a protected role, its own; any other, by whom it is for: oneself or somebody else.
import type { PermissionId } from "@modules/access/shared/types";
import type { AuthorizedUser } from "@shared/admin/types";
import { isFixedRole, protectedRoles } from "@shared/roles/protectedRoles";
import { roleGivers } from "@shared/roles/roleGivers";

export const givingPermission = (user: AuthorizedUser, roleId: string): PermissionId => {
  if (isFixedRole(roleId)) return protectedRoles[roleId].give;
  return user.isYou ? roleGivers.oneself : roleGivers.others;
};
