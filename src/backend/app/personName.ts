// The name a notice gives the person who acts (ADR-0047 §9, ADR-0048 §11.10): their Google profile's name
// (RF-US-28), never their email; «Alguien» while it has none.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";

export const personName = async (db: Kysely<Database>, userId: string): Promise<string> => {
  const user = await db
    .selectFrom("authorized_user")
    .select("name")
    .where("id", "=", userId)
    .executeTakeFirst();
  const name = user?.name ?? "";
  return name !== "" && !name.includes("@") ? name : "Alguien";
};
