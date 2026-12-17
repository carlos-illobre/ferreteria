// RF-US-01, RF-US-11: anyone takes an account's access away, but never their own, so someone can always sign in.
// The user is kept (what it did still says who, ADR-0023 §6); its sessions, passkeys and QR codes go (ADR-0031 §5).
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { ApiError } from "@backend/app/apiError";
import type { AuthorizedUser, UserEmail } from "@shared/admin/types";
import { usersOf } from "./usersOf";

export const removeUser = async (c: Context<AppEnv>, { email }: UserEmail): Promise<AuthorizedUser[]> => {
  const { db, clock, session } = c.var;
  if (email === session.email.toLowerCase())
    throw new ApiError(409, "own_email", "Nobody can take their own access away.");
  await db.transaction().execute(async (trx) => {
    const removed = await trx
      .updateTable("authorized_user")
      .set({ removed_at: clock().toISOString() })
      .where("email", "=", email)
      .where("id", "!=", session.userId)
      .returning("id")
      .executeTakeFirst();
    if (!removed) return;
    await trx.deleteFrom("session").where("user_id", "=", removed.id).execute();
    await trx.deleteFrom("passkey").where("user_id", "=", removed.id).execute();
    await trx.deleteFrom("login_code").where("user_id", "=", removed.id).execute();
  });
  return usersOf(c);
};
