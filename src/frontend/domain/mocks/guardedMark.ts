// CU-19 RF-US-20: the mark the server puts on an account that only a SuperAdministrador may take away (backend/app/usersOf.ts).
import { hasAny } from "@modules/access/shared/hasAny";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { isFixedRole } from "@shared/roles/protectedRoles";
import { mockRoles, mockUserRoles } from "./roles";

export const guardedMark = (email: string): { isGuarded?: true } => {
  const held = mockRoles.filter(({ id }) => mockUserRoles[email]?.includes(id));
  const isGuarded = held.some(
    ({ id, permissions }) => isFixedRole(id) || hasAny(permissionCatalog.guarded, permissions),
  );
  return isGuarded ? { isGuarded: true } : {};
};
