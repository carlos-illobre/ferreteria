// Who could give a permission to the person asking (RF-US-28, ADR-0047 §3): the roles that have it and the ids
// of the users who may give the asker one of those roles, never the asker: they have the permission to give it and everything it
// grants (giveRole refuses the others). The host turns ids into names.
import type { Kysely } from "kysely";
import { canDelegate } from "../shared/canDelegate";
import type { PermissionId } from "../shared/types";
import type { AccessSetup } from "./accessSetup";
import { givingPermission } from "./givingPermission";
import { grantedPermissions } from "./grantedPermissions";
import { listRoles } from "./listRoles";
import { readGrants, type UserGrant } from "./readGrants";
import type { AccessTables } from "./tables";

export interface GrantAsk {
  permission: PermissionId;
  askerId: string;
}

export interface Granters {
  roles: { id: string; name: string }[];
  userIds: string[];
}

const byUser = (grants: readonly UserGrant[]): Map<string, UserGrant[]> => {
  const users = new Map<string, UserGrant[]>();
  for (const grant of grants) users.set(grant.user_id, [...(users.get(grant.user_id) ?? []), grant]);
  return users;
};

export const whoCanGrant = async (
  db: Kysely<AccessTables>,
  setup: AccessSetup,
  { permission, askerId }: GrantAsk,
): Promise<Granters> => {
  const roles = (await listRoles(db, setup)).filter((role) => role.permissions.includes(permission));
  const grants = await readGrants(db, null);
  const holderId = setup.rules.giveRolesOfHolder.roleId;
  const isForHolder = grants.some((grant) => grant.user_id === askerId && grant.role_id === holderId);
  const giving = roles.map((role) => ({
    needed: givingPermission(setup, { roleId: role.id, isSelf: false, isForHolder }),
    granted: role.permissions,
  }));
  const userIds = [...byUser(grants)]
    .filter(([userId, own]) => {
      const held = grantedPermissions(setup, own);
      const canGive = giving.some(
        ({ needed, granted }) => held.has(needed) && canDelegate(setup.catalog, held, granted),
      );
      return userId !== askerId && canGive;
    })
    .map(([userId]) => userId)
    .sort();
  return { roles: roles.map(({ id, name }) => ({ id, name })), userIds };
};
