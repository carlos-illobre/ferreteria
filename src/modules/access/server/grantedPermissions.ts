// What a user's roles grant (ADR-0047 §2): the union of their roles' permissions plus what those need. An
// exclusive-only fixed role grants the catalogue's exclusive permissions, so a new exclusive one is its without
// migrating; an exclusive id stored in any other role, or an id the catalogue no longer has, grants nothing.
import type { PermissionId } from "../shared/types";
import { withNeeds } from "../shared/withNeeds";
import type { AccessSetup } from "./accessSetup";

// A role and one permission it stores (null: the row of a role that stores none).
export interface RoleGrant {
  role_id: string;
  permission: string | null;
}

export const grantedPermissions = (setup: AccessSetup, grants: readonly RoleGrant[]): Set<PermissionId> => {
  const { catalog, fixedRoles } = setup;
  const exclusiveOnly = new Set(fixedRoles.filter((role) => role.isExclusiveOnly).map(({ id }) => id));
  const ids = grants.flatMap(({ role_id, permission }) => {
    if (exclusiveOnly.has(role_id)) return [...catalog.exclusive];
    return permission === null || catalog.exclusive.has(permission) ? [] : [permission];
  });
  return withNeeds(catalog, ids);
};
