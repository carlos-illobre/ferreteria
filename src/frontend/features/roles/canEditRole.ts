// RF-US-16 RF-US-17 RF-US-22 (ADR-0064): whether the signed-in person may change this role (null: a new one); one they may
// not shows only to read. As the server asks (the access module's authorizeRoleChange): a protected role, its own
// permission, or nobody; one that manages people or roles, «Roles» and the Administrador's; any other, «Roles».
import { canDo } from "@domain/Access/canDo";
import { hasAny } from "@modules/access/shared/hasAny";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { guardedRole, protectedRoles } from "@shared/roles/protectedRoles";
import type { FixedRoleKey, Role } from "@shared/roles/types";

export const isGuardedRole = (role: Role | null): boolean =>
  hasAny(permissionCatalog.guarded, role?.permissions ?? []);

const canEditFixed = (fixed: FixedRoleKey): boolean => {
  const { edit } = protectedRoles[fixed];
  return edit !== null && canDo(edit);
};

export const canEditRole = (role: Role | null): boolean => {
  if (role?.fixed) return canEditFixed(role.fixed);
  return canDo("roles.manage") && (!isGuardedRole(role) || canDo(guardedRole.edit));
};
