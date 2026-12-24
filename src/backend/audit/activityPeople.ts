// Who acted, as Actividad shows them (RF-AU-04): the name and email of today of each account, also of one removed
// since; the email when it never signed in with Google and has no name.
import type { Kysely } from "kysely";
import type { ActivityPerson } from "@shared/audit/types";
import type { Database } from "@backend/db/schema";

export const activityPeople = async (
  db: Kysely<Database>,
  ids: readonly string[],
): Promise<Map<string, ActivityPerson>> => {
  if (ids.length === 0) return new Map();
  const rows = await db
    .selectFrom("authorized_user")
    .select(["id", "email", "name"])
    .where("id", "in", [...new Set(ids)])
    .execute();
  return new Map(rows.map(({ id, email, name }) => [id, { id, name: name ?? email, email }]));
};

// An account deleted from the table still has its entries.
export const unknownPerson = (id: string): ActivityPerson => ({ id, name: "Alguien", email: "" });
