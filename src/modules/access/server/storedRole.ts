// A role as stored, or 404 role_not_found (someone else deleted it, or the id never existed).
import type { Kysely, Selectable } from "kysely";
import { AccessError } from "./accessError";
import type { AccessTables } from "./tables";

export type StoredRole = Selectable<AccessTables["role"]>;

export const storedRole = async (db: Kysely<AccessTables>, id: string): Promise<StoredRole> => {
  const role = await db.selectFrom("role").selectAll().where("id", "=", id).executeTakeFirst();
  if (role === undefined)
    throw new AccessError(404, { code: "role_not_found", message: "The role no longer exists." });
  return role;
};
