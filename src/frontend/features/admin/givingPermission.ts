// RF-US-18 RF-US-22 RF-US-29 (ADR-0047 §2, §5, §8): the permission the server asks for to give or take this role to
// this person (the access module's givingPermission, with the rules of backend/app/access.ts): a fixed role, its own;
// a common one, by whom it is for: oneself, someone with Administrador, anyone else.
import type { PermissionId } from "@modules/access/shared/types";
import type { AuthorizedUser } from "@shared/admin/types";
import type { FixedRoleKey } from "@shared/roles/types";
import { isFixedRole } from "./isFixedRole";

const givingFixed: Record<FixedRoleKey, PermissionId> = {
  superAdmin: "fixed.giveSuperAdmin",
  admin: "fixed.giveAdmin",
};

export const givingPermission = (user: AuthorizedUser, roleId: string): PermissionId => {
  if (isFixedRole(roleId)) return givingFixed[roleId];
  if (user.isYou) return "users.rolesSelf";
  return user.roles?.includes("admin") ? "fixed.rolesOfAdmin" : "users.roles";
};
