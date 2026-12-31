// What one user can do and by which of their roles, to show it to somebody else (ADR-0064). The sum comes from the same two
// steps every request takes (permissionsOf: readGrants and grantedPermissions), never from a rule of its own; each role is
// then asked alone, by the same function, for what it gives.
import type { Kysely } from "kysely";
import type { PermissionId } from "../shared/types";
import type { AccessSetup } from "./accessSetup";
import { grantedPermissions } from "./grantedPermissions";
import { readGrants } from "./readGrants";
import type { AccessTables } from "./tables";

export interface UserAccessNow {
  roleIds: string[];
  // In the catalogue's order, each with the roles that give it.
  permissions: { id: PermissionId; roleIds: string[] }[];
}

export const accessOf = async (
  db: Kysely<AccessTables>,
  userId: string,
  setup: AccessSetup,
): Promise<UserAccessNow> => {
  const grants = await readGrants(db, userId);
  const held = grantedPermissions(setup, grants);
  const roleIds = [...new Set(grants.map(({ role_id }) => role_id))].sort();
  const given = roleIds.map((roleId) => ({
    roleId,
    ids: grantedPermissions(
      setup,
      grants.filter(({ role_id }) => role_id === roleId),
    ),
  }));
  const giversOf = (id: PermissionId): string[] =>
    given.filter(({ ids }) => ids.has(id)).map(({ roleId }) => roleId);
  return {
    roleIds,
    permissions: setup.catalog.permissions
      .filter(({ id }) => held.has(id))
      .map(({ id }) => ({ id, roleIds: giversOf(id) })),
  };
};
