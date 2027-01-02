// The name a notice gives the person who acts (ADR-0047 §9, ADR-0048 §11.10; RF-US-28): shownName.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { shownName } from "./shownName";

export const personName = async (db: Kysely<Database>, userId: string): Promise<string> => {
  const user = await db
    .selectFrom("authorized_user")
    .select("name")
    .where("id", "=", userId)
    .executeTakeFirst();
  return shownName(user?.name ?? null);
};
