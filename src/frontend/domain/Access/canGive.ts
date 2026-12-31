// RF-US-32 (ADR-0064): whether the signed-in person may put these permissions in a role, as the server asks (canDelegate):
// the ones they hold, or any with «Dar roles» and «Darse roles». Unknown permissions yet: nothing is hidden on a guess, like
// canDo.
import { canDelegate } from "@modules/access/shared/canDelegate";
import type { PermissionId } from "@modules/access/shared/types";
import { roleGivers } from "@shared/roles/roleGivers";
import { myPermissions } from "./myPermissions";

export const canGive = (ids: readonly PermissionId[]): boolean => {
  const held = myPermissions.value;
  return !held || canDelegate({ held, givers: Object.values(roleGivers) }, ids);
};
