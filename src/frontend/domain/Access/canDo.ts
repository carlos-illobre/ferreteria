// RF-US-22 (ADR-0047 §5): whether the signed-in person may do something: any of these permissions, or none needed.
// Read while rendering, so the screen redraws when the permissions change (RF-US-24). An action without it is not
// drawn: one canDo per action, where the action is drawn.
import { canAny } from "@modules/access/shared/can";
import type { PermissionId } from "@modules/access/shared/types";
import { myPermissions } from "./myPermissions";

export const canDo = (...ids: PermissionId[]): boolean => {
  const permissions = myPermissions.value;
  return !permissions || !ids.length || canAny(permissions, ids);
};
