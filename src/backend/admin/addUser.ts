// RF-US-01, RF-US-25: anyone authorizes a Google account; one removed before is authorized again, with its history
// and without roles nor what it had chosen (any that reached it while it was being removed go too, S11 SRV-2).
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { forgetSettings } from "@backend/app/forgetSettings";
import { newId } from "@backend/app/newId";
import { tellUserAccessChanged } from "@backend/app/tellUserAccessChanged";
import { removeUserRoles } from "@modules/access/server/removeUserRoles";
import type { AuthorizedUser, UserEmail } from "@shared/admin/types";
import { usersOf } from "@backend/app/usersOf";

export const addUser = async (c: Context<AppEnv>, { email }: UserEmail): Promise<AuthorizedUser[]> => {
  const now = c.var.clock();
  await c.var.db.transaction().execute(async (trx) => {
    const removed = await trx
      .selectFrom("authorized_user")
      .select("id")
      .where("email", "=", email)
      .where("removed_at", "is not", null)
      .executeTakeFirst();
    if (removed) {
      await removeUserRoles(trx, removed.id);
      await forgetSettings(trx, removed.id);
    }
    await trx
      .insertInto("authorized_user")
      .values({ id: newId(now), email, created_at: now.toISOString(), last_seen_at: null, removed_at: null })
      .onConflict((conflict) => conflict.column("email").doUpdateSet({ removed_at: null }))
      .execute();
  });
  await tellUserAccessChanged();
  return usersOf(c);
};
