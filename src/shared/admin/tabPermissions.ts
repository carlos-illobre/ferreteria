// RF-US-22 (permisos.md): what opens each tab of Administración that this area owns. The parameters, the business's and the system's,
// with the copies and how long the activity is kept beside them; the shop's hours, which are the business's; and who may sign in. Each part
// of Parámetros still asks for its own.
import type { PermissionId } from "@modules/access/shared/types";
import { permissions } from "./permissions";

const business: PermissionId = "params.business";
const parameters: PermissionId[] = [business, "params.edit"];

export const tabPermissions = {
  params: [...parameters, "backups.manage", "audit.manage"],
  hours: [business],
  users: permissions.map(({ id }) => id).filter((id) => !parameters.includes(id)),
} satisfies Record<string, PermissionId[]>;
