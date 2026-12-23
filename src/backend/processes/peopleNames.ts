// Who changed a diagram, as Procesos shows it (RF-PN-01, RF-PN-07): the person's Google name, also of an account no
// longer authorized (users are never deleted, ADR-0023 §6); «Alguien» while it has none, never the email, like
// personName. One query for the whole list.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";

const someone = "Alguien";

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
  const names = new Map(users.map(({ id, name }) => [id, name ?? ""]));
  return (id) => {
    const name = names.get(id) ?? "";
    return name !== "" && !name.includes("@") ? name : someone;
  };
};
