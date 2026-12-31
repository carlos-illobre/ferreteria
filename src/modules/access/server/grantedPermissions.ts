// What a user's roles grant (ADR-0047 §2, ADR-0064): the sum of their roles' permissions plus what those need, nothing
// else. A fixed role with alwaysGrants gives what the code says and every exclusive one, so a new exclusive one is its
// without migrating; an exclusive id stored in any other role, or an id the catalogue no longer has, grants nothing.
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
  const always = new Map(fixedRoles.map(({ id, alwaysGrants }) => [id, alwaysGrants]));
  const ids = grants.flatMap(({ role_id, permission }) => {
    const own = always.get(role_id);
    if (own) return [...catalog.exclusive, ...own];
    return permission === null || catalog.exclusive.has(permission) ? [] : [permission];
  });
  return withNeeds(catalog, ids);
};
