// RF-US-01, RF-US-18: the accounts that may sign in, oldest first, with when each was last seen and the ids of its
// roles; a removed one is not listed. The one asking is marked: nobody takes their own access away (RF-US-11).
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { whenText } from "@backend/app/whenText";
import type { AuthorizedUser } from "@shared/admin/types";

export const usersOf = async (c: Context<AppEnv>): Promise<AuthorizedUser[]> => {
  const { db } = c.var;
  const rows = await db
    .selectFrom("authorized_user")
    .select(["id", "email", "last_seen_at"])
    .where("removed_at", "is", null)
    .orderBy("created_at")
    .orderBy("id")
    .execute();
  const held = await db.selectFrom("user_role").select(["user_id", "role_id"]).orderBy("role_id").execute();
  const now = c.var.clock();
  return rows.map(({ id, email, last_seen_at }) => ({
    email,
    lastSeen: last_seen_at === null ? "Nunca entró" : whenText(new Date(last_seen_at), now),
    roles: held.filter(({ user_id }) => user_id === id).map(({ role_id }) => role_id),
    ...(id === c.var.session.userId ? { isYou: true } : {}),
  }));
};
