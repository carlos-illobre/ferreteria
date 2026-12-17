// RF-US-01: anyone authorizes a Google account; one removed before is authorized again, with its history.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { newId } from "@backend/app/newId";
import type { AuthorizedUser, UserEmail } from "@shared/admin/types";
import { usersOf } from "./usersOf";

export const addUser = async (c: Context<AppEnv>, { email }: UserEmail): Promise<AuthorizedUser[]> => {
  const now = c.var.clock();
  await c.var.db
    .insertInto("authorized_user")
    .values({ id: newId(now), email, created_at: now.toISOString(), last_seen_at: null, removed_at: null })
    .onConflict((conflict) => conflict.column("email").doUpdateSet({ removed_at: null }))
    .execute();
  return usersOf(c);
};
