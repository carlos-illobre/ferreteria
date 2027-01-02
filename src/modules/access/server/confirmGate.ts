// The recent proof before a change of power (RF-US-29, ADR-0047 §8): an action uses a permission marked confirm only
// if the session proved who acts a moment ago. Until then those permissions are pending: the action runs without
// them, and a refusal for one of them answers 403 confirm_needed, so the screen asks for the proof and repeats.
// Reading never asks for it.
import type { Context } from "hono";
import type { PermissionCatalog, PermissionId } from "../shared/types";
import { AccessError } from "./accessError";

const isRead = (c: Context): boolean => c.req.method === "GET" || c.req.method === "HEAD";

// The confirm permissions held that this request may not use yet.
export const pendingOf = (
  c: Context,
  {
    held,
    catalog,
    isConfirmed,
  }: { held: ReadonlySet<PermissionId>; catalog: PermissionCatalog; isConfirmed: boolean },
): ReadonlySet<PermissionId> =>
  isRead(c) || isConfirmed ? new Set() : new Set([...held].filter((id) => catalog.confirm.has(id)));

// step: only a confirmation given for it will do (signin.takeConfirmedStep).
export const confirmNeeded = (permission: PermissionId, step?: string): AccessError =>
  new AccessError(403, {
    code: "confirm_needed",
    message: "Confirm who you are to do this.",
    permission,
    ...(step !== undefined && { step }),
  });

// A refusal for a permission held but pending, from the handler after the guard: it asks to confirm instead.
export const askedToConfirm = (
  error: Error | undefined,
  pending: ReadonlySet<PermissionId>,
): AccessError | null => {
  if (!(error instanceof AccessError) || error.refusal.code !== "no_permission") return null;
  const { permission } = error.refusal;
  return permission !== undefined && pending.has(permission) ? confirmNeeded(permission) : null;
};
