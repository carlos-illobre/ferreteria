// RF-CF-08, RF-CF-31, ADR-0048 §16: whose account may keep the copies: the owner's (OWNER_EMAIL), in the first place, and, in
// the others, that of whoever may connect a Drive themselves (backups.drives, exclusive of the SuperAdministrador): who
// decides where every datum of the business goes only chooses among those who may already see it all. Looked at again
// before each copy: one that no longer may gets none.
import type { Kysely } from "kysely";
import { accessSetup } from "@backend/app/access";
import type { Database } from "@backend/db/schema";
import { permissionsOf } from "@modules/access/server/permissionsOf";

export const mayKeepCopies = async (db: Kysely<Database>, userId: string): Promise<boolean> => {
  const account = await db
    .selectFrom("authorized_user")
    .select("id")
    .where("id", "=", userId)
    .where("removed_at", "is", null)
    .executeTakeFirst();
  return account !== undefined && (await permissionsOf(db, userId, accessSetup)).has("backups.drives");
};

// The account of another SuperAdministrador with that address; null: none.
export const driveUserOf = async (db: Kysely<Database>, email: string): Promise<string | null> => {
  const account = await db
    .selectFrom("authorized_user")
    .select("id")
    .where("email", "=", email)
    .executeTakeFirst();
  return account && (await mayKeepCopies(db, account.id)) ? account.id : null;
};
