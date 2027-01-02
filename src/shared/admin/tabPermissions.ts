// RF-US-22 (permisos.md): what opens each tab of Administración that this area owns. The parameters, the business's (with the
// shop's hours) and the system's, and who may sign in. Each part of Parámetros still asks for its own.
import type { PermissionId } from "@modules/access/shared/types";
import { permissions } from "./permissions";

const parameters: PermissionId[] = ["params.business", "params.edit"];

export const tabPermissions = {
  params: parameters,
  users: permissions.map(({ id }) => id).filter((id) => !parameters.includes(id)),
} satisfies Record<string, PermissionId[]>;
