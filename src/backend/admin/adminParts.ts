// Administración by parts (ADR-0047 §3, permisos.md «Lo que comparten varias pantallas»): each part goes only to
// whoever may see it, never sent for the screen to hide. The parameters and the categories of fixed costs ask for
// params.edit; the list of emails with each one's roles, users.manage, users.roles, users.rolesSelf or an exclusive
// permission (the SuperAdministrador sees only that list); the roles that can be given, users.roles,
// users.rolesSelf, roles.manage or an exclusive permission. any: what opens the screen.
import type { PermissionId } from "@modules/access/shared/types";
import { permissionCatalog } from "@shared/roles/permissionCatalog";

const exclusive = [...permissionCatalog.exclusive];
const params: PermissionId[] = ["params.edit"];
const users: PermissionId[] = ["users.manage", "users.roles", "users.rolesSelf", ...exclusive];
const roles: PermissionId[] = ["users.roles", "users.rolesSelf", "roles.manage", ...exclusive];

export const adminParts = { params, users, roles, any: [...params, ...users] };
