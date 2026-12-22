// Who did it, as the notices of the copies say it (ADR-0048 §11.10, RF-CF-13): the person's name from their Google
// profile (RF-US-28), never their email; «Alguien» when there is none to say.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";

export const personName = async (db: Kysely<Database>, userId: string): Promise<string> => {
  const user = await db
    .selectFrom("authorized_user")
    .select("name")
    .where("id", "=", userId)
    .executeTakeFirst();
  const name = user?.name?.trim().slice(0, 100);
  return name && !name.includes("@") ? name : "Alguien";
};
