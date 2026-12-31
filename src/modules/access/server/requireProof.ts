// RF-US-29: what gives somebody a permission marked provenGiving waits for the session to prove who acts (403 confirm_needed,
// naming it), whether the actor holds it or not. The host proves it and repeats the request.
import type { PermissionId } from "../shared/types";
import type { AccessSetup } from "./accessSetup";
import { confirmNeeded } from "./confirmGate";
import type { CurrentActor } from "./currentActor";

export const requireProof = (
  { catalog }: AccessSetup,
  { isConfirmed }: CurrentActor,
  given: Iterable<PermissionId>,
): void => {
  if (isConfirmed) return;
  const waiting = [...given].find((id) => catalog.provenGiving.has(id));
  if (waiting !== undefined) throw confirmNeeded(waiting);
};
