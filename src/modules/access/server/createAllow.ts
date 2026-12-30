// The guard every route of the host declares as its first handler (ADR-0047 §3): allow(id), allow.anyOf(...ids)
// for data several screens share, allow.signedIn for what anyone signed in may do. Each reads the user's
// permissions from the database on every request (RF-US-24), leaves them in c.var.permissions (and all they hold in
// c.var.heldPermissions) and refuses with 403 no_permission. An id the catalogue lacks throws when the route is declared, so a typo never starts.
// isAllowGuard lets the host's route test check that every route starts with one, and guardIds which permissions it
// names. An action uses a permission marked confirm only once the session proved who acts (confirmGate.ts), but for
// allow.withoutConfirming(id). The one
// that let the request through goes to the setup's onPermissionUsed (allow.signedIn: anyoneSignedIn).
import type { Context, MiddlewareHandler } from "hono";
import { createMiddleware } from "hono/factory";
import type { Kysely } from "kysely";
import { anyoneSignedIn } from "./anyoneSignedIn";
import { askedToConfirm, confirmNeeded, pendingOf } from "./confirmGate";
import type { PermissionId } from "../shared/types";
import type { AccessSetup } from "./accessSetup";
import { permissionsOf } from "./permissionsOf";
import { requirePermission } from "./requirePermission";
import type { AccessTables } from "./tables";

export interface AccessEnv {
  // permissions: what this request may use; heldPermissions: also what waits for a confirmation, only to tell what
  // the person may know of, never to let an action through.
  Variables: { permissions: ReadonlySet<PermissionId>; heldPermissions: ReadonlySet<PermissionId> };
}

export interface AllowOptions<E extends AccessEnv> {
  setup: AccessSetup;
  dbOf: (c: Context<E>) => Kysely<AccessTables>;
  userIdOf: (c: Context<E>) => string;
  // Whether this session proved who acts a moment ago (RF-US-29: the fingerprint again).
  isConfirmedOf: (c: Context<E>) => boolean;
}

export interface Allow<E extends AccessEnv> {
  (id: PermissionId): MiddlewareHandler<E>;
  anyOf: (...ids: PermissionId[]) => MiddlewareHandler<E>;
  signedIn: MiddlewareHandler<E>;
  // For an action that only takes power away: the permission held is enough, also if it asks to confirm.
  withoutConfirming: (id: PermissionId) => MiddlewareHandler<E>;
}

export interface AllowKit<E extends AccessEnv> {
  allow: Allow<E>;
  isAllowGuard: (handler: unknown) => boolean;
  // The permissions a guard names (none for signedIn); undefined for anything that is not a guard.
  guardIds: (handler: unknown) => readonly PermissionId[] | undefined;
}

interface Refused {
  userId: string;
  usable: ReadonlySet<PermissionId>;
  pending: ReadonlySet<PermissionId>;
}

// None of the route's permissions is usable: one held but pending asks to confirm; otherwise 403 no_permission.
const refuse = ({ userId, usable, pending }: Refused, ids: readonly PermissionId[]): void => {
  const held = ids.find((id) => pending.has(id));
  if (held !== undefined) throw confirmNeeded(held);
  requirePermission({}, { userId, permissions: usable }, ids[0] as PermissionId);
};

// The permission that lets the request through: the first of the route's that is usable; none asked, anyone.
const usedOf = (refused: Refused, ids: readonly PermissionId[]): PermissionId => {
  if (ids.length === 0) return anyoneSignedIn;
  const used = ids.find((id) => refused.usable.has(id));
  if (used === undefined) refuse(refused, ids);
  return used as PermissionId;
};

export const createAllow = <E extends AccessEnv>(options: AllowOptions<E>): AllowKit<E> => {
  const { setup, dbOf, userIdOf, isConfirmedOf } = options;
  const guards = new WeakMap<object, readonly PermissionId[]>();
  const guard = (
    ids: readonly PermissionId[],
    isConfirmed: (c: Context<E>) => boolean = isConfirmedOf,
  ): MiddlewareHandler<E> => {
    const unknown = ids.find((id) => !setup.catalog.closure.has(id));
    if (unknown !== undefined) throw new Error(`Route guard names unknown permission ${unknown}.`);
    const handler = createMiddleware<E>(async (c, next) => {
      const held = await permissionsOf(dbOf(c), userIdOf(c), setup);
      const pending = pendingOf(c, { held, catalog: setup.catalog, isConfirmed: isConfirmed(c) });
      const usable = new Set([...held].filter((id) => !pending.has(id)));
      c.set("permissions", usable);
      c.set("heldPermissions", held);
      const used = usedOf({ userId: userIdOf(c), usable, pending }, ids);
      setup.onPermissionUsed?.(used);
      await next();
      const asked = askedToConfirm(c.error, pending);
      if (asked) throw asked;
    });
    guards.set(handler, ids);
    return handler;
  };
  const allow = Object.assign((id: PermissionId) => guard([id]), {
    anyOf: (...ids: PermissionId[]) => guard(ids),
    signedIn: guard([]),
    withoutConfirming: (id: PermissionId) => guard([id], () => true),
  });
  const guardIds = (handler: unknown): readonly PermissionId[] | undefined =>
    typeof handler === "function" ? guards.get(handler) : undefined;
  return { allow, isAllowGuard: (handler) => guardIds(handler) !== undefined, guardIds };
};
