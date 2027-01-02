// RF-US-28: the names of several people as the app shows them to others (shownName), also of an account taken away (users are
// never deleted, ADR-0023 §6): who changed a diagram (RF-PN-01, RF-PN-07), who sold (RF-RE-06). One query for the whole list.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { shownName } from "./shownName";

export const peopleNames = async (
  db: Kysely<Database>,
  ids: readonly string[],
): Promise<(id: string) => string> => {
  const users =
    ids.length === 0
      ? []
      : await db
          .selectFrom("authorized_user")
          .select(["id", "name"])
          .where("id", "in", [...ids])
          .execute();
  const names = new Map(users.map(({ id, name }) => [id, name]));
  return (id) => shownName(names.get(id) ?? null);
};
