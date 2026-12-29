// Refuses adding to a role, or giving a role with, a permission the actor does not hold (canDelegate, ADR-0047 §2,
// RF-US-32): 403 not_own_permission naming it. It counts what the actor holds, also what waits for a confirmation
// (actor.held): the SuperAdministrador (every exclusive permission) is not limited, and makes, changes and gives a
// common role without being asked to confirm who acts; only what needs an exclusive permission asks for that proof
// (RF-US-29), where it is checked (requirePermission, the confirm gate).
import { canDelegate } from "../shared/canDelegate";
import type { PermissionId } from "../shared/types";
import type { AccessSetup } from "./accessSetup";
import type { CurrentActor } from "./currentActor";
import { AccessError } from "./accessError";

export const requireDelegable = (
  { catalog }: AccessSetup,
  actor: CurrentActor,
  ids: readonly PermissionId[],
): void => {
  if (canDelegate(catalog, actor.held, ids)) return;
  throw new AccessError(403, {
    code: "not_own_permission",
    message: "Nobody gives a permission they do not have, nor a reserved one.",
    permission: ids.find((id) => !canDelegate(catalog, actor.held, [id])) as PermissionId,
  });
};
