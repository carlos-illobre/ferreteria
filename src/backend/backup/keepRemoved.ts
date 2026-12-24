// An account removed after the copy stays removed when it is restored (ADR-0048 §12, RF-US-25; S2 report 1 SRV-2):
// each account the live database has removed and the restored one does not gets the live removed_at, and loses its
// roles, as removing it does (removeUserRoles), so authorized again it enters without any. Its sessions and passkeys
// never come back: the copy has none. Answers their profile names, never their emails.
import type { Kysely } from "kysely";
import { personName } from "@backend/app/personName";
import type { Database } from "@backend/db/schema";
import { removeUserRoles } from "@modules/access/server/removeUserRoles";

export const keepRemoved = async (live: Kysely<Database>, restored: Kysely<Database>): Promise<string[]> => {
  const removed = await live
    .selectFrom("authorized_user")
    .select(["id", "removed_at"])
    .where("removed_at", "is not", null)
    .orderBy("removed_at")
    .execute();
  const names: string[] = [];
  await restored.transaction().execute(async (trx) => {
    for (const { id, removed_at } of removed) {
      const back = await trx
        .updateTable("authorized_user")
        .set({ removed_at })
        .where("id", "=", id)
        .where("removed_at", "is", null)
        .executeTakeFirst();
      if (back.numUpdatedRows === 0n) continue;
      await removeUserRoles(trx, id);
      names.push(await personName(live, id));
    }
  });
  return names;
};
