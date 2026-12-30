// RF-US-22 (permisos.md): what opens each tab of Administración that this area owns. The parameters, with the copies and
// how long the activity is kept beside them; the shop's hours, which are a parameter; and who may sign in. Each part
// of Parámetros still asks for its own.
import type { PermissionId } from "@modules/access/shared/types";
import { permissions } from "./permissions";

const parameters: PermissionId = "params.edit";

export const tabPermissions = {
  params: [parameters, "backups.manage", "audit.manage"],
  hours: [parameters],
  users: permissions.map(({ id }) => id).filter((id) => id !== parameters),
} satisfies Record<string, PermissionId[]>;
