// ADR-0047 §2, §5: whether the signed-in person may hand these permissions out, in a role or by giving a role, as the
// server asks (canDelegate): only what they hold, unless they have the SuperAdministrador. Unknown permissions yet:
// nothing is hidden on a guess, like canDo.
import { canDelegate } from "@modules/access/shared/canDelegate";
import type { PermissionId } from "@modules/access/shared/types";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { myPermissions } from "./myPermissions";

export const canGive = (ids: readonly PermissionId[]): boolean => {
  const permissions = myPermissions.value;
  return !permissions || canDelegate(permissionCatalog, permissions, ids);
};
