// Every role as the screens show it (RF-US-16, RF-US-17, ADR-0047 §2): the fixed ones first, in the host's order,
// then the rest by name. Permissions come with what they need and in the catalogue's order; an exclusive-only
// fixed role shows the catalogue's exclusive ones.
import type { Kysely } from "kysely";
import type { Role } from "../shared/types";
import type { AccessSetup } from "./accessSetup";
import { grantedPermissions } from "./grantedPermissions";
import type { AccessTables } from "./tables";

export const listRoles = async (db: Kysely<AccessTables>, setup: AccessSetup): Promise<Role[]> => {
  const roles = await db.selectFrom("role").selectAll().orderBy("name_key").execute();
  const stored = await db.selectFrom("role_permission").select(["role_id", "permission"]).execute();
  const fixedIds = setup.fixedRoles.map(({ id }) => id);
  const rank = (id: string): number => (fixedIds.includes(id) ? fixedIds.indexOf(id) : fixedIds.length);
  return roles
    .map(({ id, name, description, version }) => {
      const granted = grantedPermissions(setup, [
        { role_id: id, permission: null },
        ...stored.filter((row) => row.role_id === id),
      ]);
      const permissions = setup.catalog.permissions.map((p) => p.id).filter((p) => granted.has(p));
      return { id, name, description, version, isFixed: fixedIds.includes(id), permissions };
    })
    .sort((a, b) => rank(a.id) - rank(b.id));
};
