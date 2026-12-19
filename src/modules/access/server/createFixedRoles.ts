// Creates the host's fixed roles that do not exist yet, each with its initial permissions (RF-US-17, ADR-0047 §6),
// for the host's migration. A role that already exists is left as it is, so running it again changes nothing.
import type { Kysely } from "kysely";
import type { FixedRole } from "../shared/fixedRoles";
import { roleNameKey } from "./roleNameKey";
import type { AccessTables } from "./tables";

export interface FixedRolesStart {
  fixedRoles: readonly FixedRole[];
  // When they are created (ISO instant).
  now: string;
}

export const createFixedRoles = async (
  db: Kysely<AccessTables>,
  { fixedRoles, now }: FixedRolesStart,
): Promise<void> => {
  const existing = (await db.selectFrom("role").select("id").execute()).map(({ id }) => id);
  for (const role of fixedRoles.filter(({ id }) => !existing.includes(id))) {
    const { id, name, initialPermissions } = role;
    await db
      .insertInto("role")
      .values({ id, name, name_key: roleNameKey(name), description: "", version: 1, created_at: now })
      .execute();
    if (initialPermissions.length === 0) continue;
    await db
      .insertInto("role_permission")
      .values(initialPermissions.map((permission) => ({ role_id: id, permission })))
      .execute();
  }
};
