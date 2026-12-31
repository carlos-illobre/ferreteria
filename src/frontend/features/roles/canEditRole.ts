// RF-US-16 RF-US-17 RF-US-22 (ADR-0064): whether the signed-in person may change this role (null: a new one); one they may
// not shows only to read. As the server asks (the access module's authorizeRoleChange): a protected role, its own
// permission, or nobody; any other, «Roles».
import { canDo } from "@domain/Access/canDo";
import { protectedRoles } from "@shared/roles/protectedRoles";
import type { Role } from "@shared/roles/types";

export const canEditRole = (role: Role | null): boolean => {
  if (!role?.fixed) return canDo("roles.manage");
  const { edit } = protectedRoles[role.fixed];
  return edit !== null && canDo(edit);
};
