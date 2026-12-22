// A new session for an authorized user (ADR-0031 §2, ADR-0043 §4; RF-US-05, RF-US-09): 32 random bytes in the
// __Host-session cookie, HttpOnly, Secure and SameSite=Lax; the database keeps only their hash. The phone's lasts
// phoneSessionDays and is unlocked until the end of today (Google counts as the day's fingerprint); the computer's
// cookie goes when Chrome closes, and the server ends it after computerSessionDays at most (securityLimits). The session this browser had, if any, ends:
// its cookie is replaced.
import { randomBytes } from "node:crypto";
import type { Context } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import type { AppEnv } from "@backend/app/appEnv";
import { hashToken } from "@modules/signin/server/hashToken";
import { sessionCookie } from "@modules/signin/server/cookies";
import type { Device } from "@modules/signin/shared/types";
import { securityLimits } from "@shared/security/securityLimits";
import { endOfDay } from "./endOfDay";

const dayMs = 24 * 60 * 60 * 1000;
const daysOf: Record<Device, number> = {
  phone: securityLimits.phoneSessionDays,
  computer: securityLimits.computerSessionDays,
};

export const startSession = async (c: Context<AppEnv>, userId: string, device: Device): Promise<void> => {
  const { db, clock } = c.var;
  const now = clock();
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(now.getTime() + daysOf[device] * dayMs);
  const unlockedUntil = device === "phone" ? endOfDay(now) : expiresAt;
  const replaced = hashToken(getCookie(c, sessionCookie) ?? "");
  await db.transaction().execute(async (trx) => {
    await trx.deleteFrom("session").where("token_hash", "=", replaced).execute();
    await trx
      .insertInto("session")
      .values({
        token_hash: hashToken(token),
        user_id: userId,
        device,
        expires_at: expiresAt.toISOString(),
        unlocked_until: unlockedUntil.toISOString(),
        created_at: now.toISOString(),
        confirmed_until: null,
      })
      .execute();
    await trx
      .updateTable("authorized_user")
      .set({ last_seen_at: now.toISOString() })
      .where("id", "=", userId)
      .execute();
  });
  setCookie(c, sessionCookie, token, {
    path: "/",
    secure: true,
    httpOnly: true,
    sameSite: "Lax",
    ...(device === "phone" ? { maxAge: daysOf.phone * 24 * 60 * 60 } : {}),
  });
};
