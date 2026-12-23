// A new session for an account the host let in (ADR-0031 §2, ADR-0043 §4; RF-US-05, RF-US-09): 32 random bytes in the
// __Host-session cookie, HttpOnly, Secure and SameSite=Lax; the database keeps only their hash, and a ref that names
// the session and opens nothing (ADR-0050 §4). The phone's lasts phoneSessionDays (its cookie too) and is unlocked
// until the host's dayEndOf (Google counts as the day's fingerprint); the computer's cookie goes when the browser
// closes, and the session ends after computerSessionDays at most. The session this browser had, if any, ends: its
// cookie is replaced. Then the host hears that the person was seen, and the new session is left in c.var.session, so
// whatever reads the request once its handler ends (an audit of the sign-in, ADR-0050 §4) knows who came in.
import { randomBytes } from "node:crypto";
import type { Context } from "hono";
import { setCookie } from "hono/cookie";
import type { Device } from "../shared/types";
import { sessionCookie } from "./cookies";
import { hashToken } from "./hashToken";
import type { SigninEnv, SigninSetup } from "./signinSetup";
import { tokenHashOf } from "./tokenHashOf";

const daySeconds = 24 * 60 * 60;

export interface NewSession {
  userId: string;
  device: Device;
}

export const startSession = async <E extends SigninEnv>(
  setup: SigninSetup<E>,
  c: Context<E>,
  { userId, device }: NewSession,
): Promise<void> => {
  const now = setup.clockOf(c);
  const token = randomBytes(32).toString("base64url");
  const days = device === "phone" ? setup.limits.phoneSessionDays : setup.limits.computerSessionDays;
  const expiresAt = new Date(now.getTime() + days * daySeconds * 1000);
  const unlockedUntil = device === "phone" ? setup.dayEndOf(now) : expiresAt;
  const replaced = tokenHashOf(c);
  const ref = setup.newId(now);
  await setup
    .dbOf(c)
    .transaction()
    .execute(async (trx) => {
      await trx.deleteFrom("session").where("token_hash", "=", replaced).execute();
      await trx
        .insertInto("session")
        .values({
          token_hash: hashToken(token),
          ref,
          user_id: userId,
          device,
          expires_at: expiresAt.toISOString(),
          unlocked_until: unlockedUntil.toISOString(),
          created_at: now.toISOString(),
          confirmed_until: null,
          confirmed_with: null,
        })
        .execute();
    });
  const lasts = device === "phone" ? { maxAge: days * daySeconds } : {};
  setCookie(c, sessionCookie, token, { path: "/", secure: true, httpOnly: true, sameSite: "Lax", ...lasts });
  await setup.accounts.onSeen(c, userId, now);
  // The host let this account in a moment ago, so it has it.
  const { email } = (await setup.accounts.ofUser(c, userId)) as { email: string };
  c.set("session", { userId, email, device, isConfirmed: false, ref });
};
