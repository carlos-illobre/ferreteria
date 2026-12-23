// Why an action was let through (RF-AU-08, ADR-0050 §4), for the audit's reasonsOf: the permission the route's allow
// let it through with (allow runs before audit opens the action, so it is read from the route's guard) and each one
// an operation's check noted inside the handler (onPermissionUsed), with its name, the roles the person holds now that give it (directly or by what it needs, as the access
// module grants them) with their names of now, and, for one marked confirm, how and when the session confirmed who
// acts. allow.signedIn alone says «cualquiera que entra»; next to a real permission it adds nothing.
import type { Context } from "hono";
import { matchedRoutes } from "hono/route";
import { anyoneSignedIn } from "@modules/access/server/anyoneSignedIn";
import { grantedPermissions } from "@modules/access/server/grantedPermissions";
import { readGrants, type UserGrant } from "@modules/access/server/readGrants";
import type { PermissionDeclaration } from "@modules/access/shared/types";
import type { AuditReason } from "@modules/audit/shared/types";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { securityLimits } from "@shared/security/securityLimits";
import { accessSetup, guardIds } from "./access";
import type { AppEnv } from "./appEnv";
import { signin } from "./signin";

type Confirmation = AuditReason["confirmation"];
type GrantedBy = AuditReason["grantedBy"];

const anyone: AuditReason = {
  permission: anyoneSignedIn,
  name: "Lo puede hacer cualquiera que entra",
  grantedBy: [],
  confirmation: null,
};

// A noted permission let a guard through, so the catalogue has it.
const nameOf = (permission: string): string =>
  (permissionCatalog.permissions.find(({ id }) => id === permission) as PermissionDeclaration).name;

// Each role the person holds (some, since a permission let them through), with its name and everything it grants.
const rolesOf = async (
  c: Context<AppEnv>,
): Promise<{ roleId: string; roleName: string; grants: Set<string> }[]> => {
  const grants = await readGrants(c.var.db, c.var.session.userId);
  const roleIds = [...new Set(grants.map(({ role_id }) => role_id))];
  const roles = await c.var.db.selectFrom("role").select(["id", "name"]).where("id", "in", roleIds).execute();
  const ofRole = (roleId: string): UserGrant[] => grants.filter(({ role_id }) => role_id === roleId);
  return roles.map(({ id, name }) => ({
    roleId: id,
    roleName: name,
    grants: grantedPermissions(accessSetup, ofRole(id)),
  }));
};

// How the session last confirmed who acts, and when (its confirmed_until less the minutes a confirmation lasts); the
// confirmation writes both columns, so a session confirmed before its method was kept has none.
const confirmationOf = async (c: Context<AppEnv>): Promise<Confirmation> => {
  const session = await c.var.db
    .selectFrom("session")
    .select(["confirmed_with", "confirmed_until"])
    .where("token_hash", "=", signin.tokenHashOf(c))
    .executeTakeFirstOrThrow();
  if (session.confirmed_with === null) return null;
  const at = Date.parse(session.confirmed_until as string) - securityLimits.confirmationMinutes * 60 * 1000;
  return { method: session.confirmed_with, at: new Date(at).toISOString() };
};

// The permission of the route's guard the request was let through with: the first usable one; none named, anyone.
// A sign-in route has no guard: whoever an authorized account is may sign in.
const guardUsed = (c: Context<AppEnv>): string => {
  const ids = matchedRoutes(c)
    .map(({ handler }) => guardIds(handler))
    .find((guard) => guard !== undefined);
  return ids?.find((id) => c.var.permissions.has(id)) ?? anyoneSignedIn;
};

export const auditReasons = async (
  c: Context<AppEnv>,
  permissions: readonly string[],
): Promise<readonly AuditReason[]> => {
  const used = new Set([guardUsed(c), ...permissions]);
  const noted = [...used].filter((id) => id !== anyoneSignedIn);
  if (noted.length === 0) return [anyone];
  const roles = await rolesOf(c);
  const confirmation = noted.some((id) => permissionCatalog.confirm.has(id)) ? await confirmationOf(c) : null;
  return noted.map((permission) => {
    const grantedBy: GrantedBy = roles
      .filter(({ grants }) => grants.has(permission))
      .map(({ roleId, roleName }) => ({ roleId, roleName }));
    const confirms = permissionCatalog.confirm.has(permission);
    return { permission, name: nameOf(permission), grantedBy, confirmation: confirms ? confirmation : null };
  });
};
