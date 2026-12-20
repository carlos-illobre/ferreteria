// Refuses adding to a role, or giving a role with, a permission the actor does not hold (canDelegate, ADR-0047 §2,
// RF-US-32): 403 not_own_permission naming it. One who would be unlimited once confirmed (the SuperAdministrador before the proof)
// gets 403 confirm_needed instead (RF-US-29), so the screen asks for the proof and repeats.
import { canDelegate } from "../shared/canDelegate";
import type { PermissionId } from "../shared/types";
import type { AccessSetup } from "./accessSetup";
import { confirmNeeded } from "./confirmGate";
import type { CurrentActor } from "./currentActor";
import { AccessError } from "./accessError";

export const requireDelegable = (
  { catalog }: AccessSetup,
  actor: CurrentActor,
  ids: readonly PermissionId[],
): void => {
  if (canDelegate(catalog, actor.permissions, ids)) return;
  const pending = [...actor.held].find((id) => !actor.permissions.has(id));
  if (pending !== undefined && canDelegate(catalog, actor.held, ids)) throw confirmNeeded(pending);
  throw new AccessError(403, {
    code: "not_own_permission",
    message: "Nobody gives a permission they do not have.",
    permission: ids.find((id) => !actor.permissions.has(id)) as PermissionId,
  });
};
