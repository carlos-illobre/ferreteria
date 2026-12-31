// RF-US-18 RF-US-22 RF-US-29 (ADR-0064): the permission the server asks for to give or take this role to this person (the
// access module's givingPermission): a protected role, its own; one that manages people or roles, the Administrador's; any
// other, by whom it is for: oneself or somebody else.
import { hasAny } from "@modules/access/shared/hasAny";
import type { PermissionId } from "@modules/access/shared/types";
import type { AuthorizedUser } from "@shared/admin/types";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { guardedRole, isFixedRole, protectedRoles } from "@shared/roles/protectedRoles";
import { roleGivers } from "@shared/roles/roleGivers";
import type { RoleChoice } from "@shared/roles/types";

export const givingPermission = (user: AuthorizedUser, role: RoleChoice): PermissionId => {
  if (isFixedRole(role.id)) return protectedRoles[role.id].give;
  if (hasAny(permissionCatalog.guarded, role.permissions)) return guardedRole.give;
  return user.isYou ? roleGivers.oneself : roleGivers.others;
};
