// Administración by parts (ADR-0047 §3, permisos.md «Lo que comparten varias pantallas»): each part goes only to
// whoever may see it, never sent for the screen to hide. The parameters and the categories of fixed costs ask for
// params.edit; the list of emails, users.manage, users.roles, users.rolesSelf or an exclusive permission (the
// SuperAdministrador sees only that list). any: what opens the screen.
import type { PermissionId } from "@modules/access/shared/types";
import { permissionCatalog } from "@shared/roles/permissionCatalog";

const params: PermissionId[] = ["params.edit"];
const users: PermissionId[] = [
  "users.manage",
  "users.roles",
  "users.rolesSelf",
  ...permissionCatalog.exclusive,
];

export const adminParts = { params, users, any: [...params, ...users] };
