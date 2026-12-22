// RF-US-29 (ADR-0047 §8): once the person proved who acts (the fingerprint or Google again), this session, and no
// other of theirs, may make changes of power for confirmationMinutes (securityLimits).
import type { Context } from "hono";
import { getCookie } from "hono/cookie";
import type { Kysely } from "kysely";
import type { AppEnv } from "@backend/app/appEnv";
import { hashToken } from "@modules/signin/server/hashToken";
import { sessionCookie } from "@modules/signin/server/cookies";
import type { Database } from "@backend/db/schema";
import { securityLimits } from "@shared/security/securityLimits";

const lastsMs = securityLimits.confirmationMinutes * 60 * 1000;

// The hash of the session this request carries: the one confirmed. Only asked once the session was found, so the
// cookie is there.
export const requestTokenHash = (c: Context<AppEnv>): string =>
  hashToken(getCookie(c, sessionCookie) as string);

export const confirmSession = async (
  db: Kysely<Database>,
  { tokenHash, now }: { tokenHash: string; now: Date },
): Promise<void> => {
  await db
    .updateTable("session")
    .set({ confirmed_until: new Date(now.getTime() + lastsMs).toISOString() })
    .where("token_hash", "=", tokenHash)
    .execute();
};
