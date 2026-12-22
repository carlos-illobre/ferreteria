// Why a request has no session (ADR-0031 §5, RF-US-31): the cookie's session belongs to an account taken away
// (401 account_removed: the device forgets what it kept), or it expired, is locked or is none (401 session_expired,
// RF-US-10). Only the holder of that session's token learns the first: nobody else can ask about an account.
import type { Context } from "hono";
import { getCookie } from "hono/cookie";
import type { AppEnv } from "./appEnv";
import { ApiError } from "@modules/request-guard/server/apiError";
import { hashToken } from "@modules/signin/server/hashToken";
import { sessionCookie } from "@modules/signin/server/cookies";

export const sessionEnded = async (c: Context<AppEnv>): Promise<ApiError> => {
  const removed = await c.var.db
    .selectFrom("session")
    .innerJoin("authorized_user", "authorized_user.id", "session.user_id")
    .select("session.user_id")
    .where("session.token_hash", "=", hashToken(getCookie(c, sessionCookie) ?? ""))
    .where("authorized_user.removed_at", "is not", null)
    .executeTakeFirst();
  return removed
    ? new ApiError(401, "account_removed", "This account no longer has access.")
    : new ApiError(401, "session_expired", "Sign in again.");
};
