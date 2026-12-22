// Who is asking (ADR-0031 §2, ADR-0043 §4): the session of the __Host-session cookie, if it has not expired
// and, on a phone, is unlocked for today (RF-US-09), of a user not removed (CU-01); undefined otherwise. Whether it
// confirmed who acts a moment ago (RF-US-29).
import type { Context } from "hono";
import { getCookie } from "hono/cookie";
import type { AppEnv } from "./appEnv";
import { hashToken } from "@modules/signin/server/hashToken";
import { sessionCookie } from "@modules/signin/server/cookies";

export const findSession = async (
  c: Context<AppEnv>,
): Promise<AppEnv["Variables"]["session"] | undefined> => {
  const token = getCookie(c, sessionCookie) ?? "";
  const now = c.var.clock().toISOString();
  const found = await c.var.db
    .selectFrom("session")
    .innerJoin("authorized_user", "authorized_user.id", "session.user_id")
    .select([
      "session.user_id as userId",
      "authorized_user.email",
      "session.device",
      "session.confirmed_until",
    ])
    .where("session.token_hash", "=", hashToken(token))
    .where("session.expires_at", ">", now)
    .where("session.unlocked_until", ">", now)
    .where("authorized_user.removed_at", "is", null)
    .executeTakeFirst();
  if (!found) return undefined;
  const { confirmed_until, ...session } = found;
  return { ...session, isConfirmed: confirmed_until !== null && confirmed_until > now };
};
