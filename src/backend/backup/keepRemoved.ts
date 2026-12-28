// An account removed after the copy stays removed when it is restored (ADR-0048 §12, RF-US-25; S2 report 1 SRV-2;
// S7 SRV-2): each account removed now and not in the restored database gets its removed_at, and loses its roles and
// what it chose, as removing it does (removeUserRoles, forgetSettings), so authorized again it enters without any. Its
// sessions and passkeys never come back: the copy has none. Answers their ids.
import type { Kysely } from "kysely";
import { forgetSettings } from "@backend/app/forgetSettings";
import type { Database } from "@backend/db/schema";
import { removeUserRoles } from "@modules/access/server/removeUserRoles";
import type { AccessNow } from "./accessNow";

export const keepRemoved = async (
  { removed }: Pick<AccessNow, "removed">,
  restored: Kysely<Database>,
): Promise<string[]> => {
  const ids: string[] = [];
  await restored.transaction().execute(async (trx) => {
    for (const { id, removedAt } of removed) {
      const back = await trx
        .updateTable("authorized_user")
        .set({ removed_at: removedAt })
        .where("id", "=", id)
        .where("removed_at", "is", null)
        .executeTakeFirst();
      if (back.numUpdatedRows === 0n) continue;
      await removeUserRoles(trx, id);
      await forgetSettings(trx, id);
      ids.push(id);
    }
  });
  return ids;
};
