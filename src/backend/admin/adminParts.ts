// Administración by parts (ADR-0047 §3, permisos.md «Lo que comparten varias pantallas»): each part goes only to
// whoever may see it, never sent for the screen to hide. The business's parameters, with the
// shop's hours and the categories of fixed costs, ask for params.business; the system's, with «Datos públicos», for params.edit; the list of emails with each one's roles, users.manage, users.roles, users.rolesSelf or an exclusive
// permission (the SuperAdministrador sees only that list); the roles that can be given, users.roles,
// users.rolesSelf, roles.manage or an exclusive permission. any: what opens the screen.
import { peopleReaders } from "@backend/app/peopleReaders";
import type { PermissionId } from "@modules/access/shared/types";
import { permissionCatalog } from "@shared/roles/permissionCatalog";

const exclusive = [...permissionCatalog.exclusive];
const business: PermissionId[] = ["params.business"];
const system: PermissionId[] = ["params.edit"];
const params = [...business, ...system];
const users: PermissionId[] = [...peopleReaders];
const roles: PermissionId[] = ["users.roles", "users.rolesSelf", "roles.manage", ...exclusive];

export const adminParts = { business, system, params, users, roles, any: [...params, ...users] };
