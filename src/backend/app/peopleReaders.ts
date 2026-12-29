// ADR-0047 §3, permisos.md «Lo que comparten varias pantallas»: who gets the people that may sign in, with their
// address and their roles, in Administración and in Roles: users.manage, users.roles, users.rolesSelf or an exclusive
// permission. «Roles» alone does not.
import type { PermissionId } from "@modules/access/shared/types";
import { permissionCatalog } from "@shared/roles/permissionCatalog";

export const peopleReaders: readonly PermissionId[] = [
  "users.manage",
  "users.roles",
  "users.rolesSelf",
  ...permissionCatalog.exclusive,
];
