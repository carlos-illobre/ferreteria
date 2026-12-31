// What one role grants (ADR-0047 §2): its stored permissions with what they need; a fixed role with
// alwaysGrants, what the code says.
import type { Kysely } from "kysely";
import type { PermissionId } from "../shared/types";
import type { AccessSetup } from "./accessSetup";
import { grantedPermissions } from "./grantedPermissions";
import type { AccessTables } from "./tables";

export const rolePermissions = async (
  db: Kysely<AccessTables>,
  setup: AccessSetup,
  roleId: string,
): Promise<Set<PermissionId>> => {
  const stored = await db
    .selectFrom("role_permission")
    .select(["role_id", "permission"])
    .where("role_id", "=", roleId)
    .execute();
  return grantedPermissions(setup, [{ role_id: roleId, permission: null }, ...stored]);
};
