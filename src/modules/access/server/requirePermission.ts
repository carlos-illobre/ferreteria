// Refuses an action the actor's permissions do not allow (RF-US-19): 403 no_permission, naming the one missing.
import { AccessError } from "./accessError";
import type { Actor } from "./accessSetup";

export const requirePermission = (actor: Actor, permission: string): void => {
  if (!actor.permissions.has(permission))
    throw new AccessError(403, {
      code: "no_permission",
      message: "This needs a permission you do not have.",
      permission,
    });
};
