// A user's permissions, read from the database on every request (ADR-0047 §3): a role or permission taken away
// applies from the next request (RF-US-24). One query, on the index of user_role by user.
import type { Kysely } from "kysely";
import type { PermissionId } from "../shared/types";
import type { AccessSetup } from "./accessSetup";
import { grantedPermissions } from "./grantedPermissions";
import { readGrants } from "./readGrants";
import type { AccessTables } from "./tables";

export const permissionsOf = async (
  db: Kysely<AccessTables>,
  userId: string,
  setup: AccessSetup,
): Promise<Set<PermissionId>> => grantedPermissions(setup, await readGrants(db, userId));
