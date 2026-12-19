// RF-US-16 RF-US-17 RF-US-22 (ADR-0047 §2, §5): whether the signed-in person may change this role (null: a new one);
// one they may not shows only to read. As the server asks (the access module's authorizeRoleChange): a new or common
// role, «Roles»; the Administrador, «Cambiar el rol Administrador»; the SuperAdministrador, nobody.
import { canDo } from "@domain/Access/canDo";
import type { Role } from "@shared/roles/types";

export const canEditRole = (role: Role | null): boolean => {
  if (!role?.fixed) return canDo("roles.manage");
  return role.fixed === "admin" && canDo("fixed.editAdmin");
};
