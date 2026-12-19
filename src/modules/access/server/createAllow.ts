// The guard every route of the host declares as its first handler (ADR-0047 §3): allow(id), allow.anyOf(...ids)
// for data several screens share, allow.signedIn for what anyone signed in may do. Each reads the user's
// permissions from the database on every request (RF-US-24), leaves them in c.var.permissions and refuses with
// 403 no_permission. An id the catalogue lacks throws when the route is declared, so a typo never starts.
// isAllowGuard lets the host's route test check that every route starts with one.
import type { Context, MiddlewareHandler } from "hono";
import { createMiddleware } from "hono/factory";
import type { Kysely } from "kysely";
import { canAny } from "../shared/can";
import type { PermissionId } from "../shared/types";
import type { AccessSetup } from "./accessSetup";
import { permissionsOf } from "./permissionsOf";
import { requirePermission } from "./requirePermission";
import type { AccessTables } from "./tables";

export interface AccessEnv {
  Variables: { permissions: ReadonlySet<PermissionId> };
}

export interface AllowOptions<E extends AccessEnv> {
  setup: AccessSetup;
  dbOf: (c: Context<E>) => Kysely<AccessTables>;
  userIdOf: (c: Context<E>) => string;
}

export interface Allow<E extends AccessEnv> {
  (id: PermissionId): MiddlewareHandler<E>;
  anyOf: (...ids: PermissionId[]) => MiddlewareHandler<E>;
  signedIn: MiddlewareHandler<E>;
}

export interface AllowKit<E extends AccessEnv> {
  allow: Allow<E>;
  isAllowGuard: (handler: unknown) => boolean;
}

export const createAllow = <E extends AccessEnv>({ setup, dbOf, userIdOf }: AllowOptions<E>): AllowKit<E> => {
  const guards = new WeakSet<object>();
  const guard = (ids: readonly PermissionId[]): MiddlewareHandler<E> => {
    const unknown = ids.find((id) => !setup.catalog.closure.has(id));
    if (unknown !== undefined) throw new Error(`Route guard names unknown permission ${unknown}.`);
    const handler = createMiddleware<E>(async (c, next) => {
      const permissions = await permissionsOf(dbOf(c), userIdOf(c), setup);
      c.set("permissions", permissions);
      if (ids.length > 0 && !canAny(permissions, ids))
        requirePermission({ userId: userIdOf(c), permissions }, ids[0] as PermissionId);
      await next();
    });
    guards.add(handler);
    return handler;
  };
  const allow = Object.assign((id: PermissionId) => guard([id]), {
    anyOf: (...ids: PermissionId[]) => guard(ids),
    signedIn: guard([]),
  });
  return { allow, isAllowGuard: (handler) => typeof handler === "function" && guards.has(handler) };
};
