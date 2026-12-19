// The roles of one user (or of everyone, with null), each with its stored permissions: one row per pair, null
// for a role that stores none (ADR-0047 §2).
import type { Kysely } from "kysely";
import type { RoleGrant } from "./grantedPermissions";
import type { AccessTables } from "./tables";

export interface UserGrant extends RoleGrant {
  user_id: string;
}

export const readGrants = (db: Kysely<AccessTables>, userId: string | null): Promise<UserGrant[]> =>
  db
    .selectFrom("user_role")
    .leftJoin("role_permission", "role_permission.role_id", "user_role.role_id")
    .select(["user_role.user_id", "user_role.role_id", "role_permission.permission"])
    .$if(userId !== null, (query) => query.where("user_role.user_id", "=", userId as string))
    .execute();
