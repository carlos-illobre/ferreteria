// Refuses an action the actor's permissions do not allow (RF-US-19): 403 no_permission, naming the one missing.
// One that lets it through is told to the host's onPermissionUsed (ADR-0047 §1).
import { AccessError } from "./accessError";
import type { AccessSetup, Actor } from "./accessSetup";

export const requirePermission = (
  { onPermissionUsed }: Pick<AccessSetup, "onPermissionUsed">,
  actor: Actor,
  permission: string,
): void => {
  if (!actor.permissions.has(permission))
    throw new AccessError(403, {
      code: "no_permission",
      message: "This needs a permission you do not have.",
      permission,
    });
  onPermissionUsed?.(permission);
};
