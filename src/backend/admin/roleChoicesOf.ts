// CU-19 RF-US-18: the roles Administración offers to give, the fixed ones first, as Roles lists them, with what
// each grants (the screen offers only those the person may give, canDelegate).
import type { Kysely } from "kysely";
import { accessSetup } from "@backend/app/access";
import type { Database } from "@backend/db/schema";
import { listRoles } from "@modules/access/server/listRoles";
import { shownRole } from "@shared/roles/shownRole";
import type { RoleChoice } from "@shared/roles/types";

export const roleChoicesOf = async (db: Kysely<Database>): Promise<RoleChoice[]> =>
  (await listRoles(db, accessSetup)).map((role) => {
    const { id, name, description, permissions, fixed } = shownRole(role);
    return fixed ? { id, name, description, permissions, fixed } : { id, name, description, permissions };
  });
