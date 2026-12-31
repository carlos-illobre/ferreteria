// Refuses adding to a role a permission the actor may not put in one (canDelegate, ADR-0064, RF-US-32): 403
// not_own_permission naming it. It counts what the actor holds, also what waits for a confirmation (actor.held).
import { canDelegate } from "../shared/canDelegate";
import type { PermissionId } from "../shared/types";
import type { AccessSetup } from "./accessSetup";
import type { CurrentActor } from "./currentActor";
import { AccessError } from "./accessError";

export const requireDelegable = (
  { rules }: AccessSetup,
  { held }: CurrentActor,
  ids: readonly PermissionId[],
): void => {
  if (canDelegate({ held, givers: [rules.giveRoles, rules.giveOwnRoles] }, ids)) return;
  throw new AccessError(403, {
    code: "not_own_permission",
    message: "Adding a permission one lacks asks for giving roles to others and to oneself.",
    permission: ids.find((id) => !held.has(id)) as PermissionId,
  });
};
