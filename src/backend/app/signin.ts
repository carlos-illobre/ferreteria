// Where Ferrebress plugs in the sign-in module (ADR-0053 §2, §4): the accounts are authorized_user (RF-US-01, RF-US-28,
// RF-US-31), the phone stays unlocked until 23:59 of the business day in Argentina, which has had no daylight saving
// time since 2009 (RF-US-09), the phone tells the computer's time on the shop's clock, the Google client comes from
// the server's env (ADR-0049 §2, never in the repository), signing out closes that device's event channel (ADR-0030),
// and the numbers come from securityLimits (RF-CF-17: the module never reads the file).
import { createSignin } from "@modules/signin/server/createSignin";
import type { SigninSetup } from "@modules/signin/server/signinSetup";
import { securityLimits } from "@shared/security/securityLimits";
import type { AppEnv } from "./appEnv";
import { businessDay } from "./businessDay";
import { dayEnd } from "./dayEnd";
import { clientIp } from "./clientIp";
import { events } from "./events";
import { newId } from "./newId";
import { shopClock } from "./shopClock";

const { phoneSessionDays, computerSessionDays, confirmationMinutes, freshProofMinutes } = securityLimits;
const { passkeyChallengeMinutes, computerCodeSeconds, computerCodesPerNetwork, computerCodesInAll } =
  securityLimits;
const { confirmCodesPerAccount, challengesPerCode } = securityLimits;
const { signInFailures, signInFailureMinutes, googleReturnMinutes } = securityLimits;
const { fingerprintsPerAccount, fingerprintMinutes, clockToleranceMinutes } = securityLimits;

const signinSetup: SigninSetup<AppEnv> = {
  dbOf: (c) => c.var.db,
  clockOf: (c) => c.var.clock(),
  elapsedMsOf: () => performance.now(),
  newId,
  accounts: {
    ofGoogle: async (c, { email, name }) => {
      const { db } = c.var;
      const user = await db
        .selectFrom("authorized_user")
        .select("id")
        .where("email", "=", email)
        .where("removed_at", "is", null)
        .executeTakeFirst();
      // RF-US-28: the name as Google has it now; a profile without one keeps the one kept before.
      if (user && name !== null)
        await db.updateTable("authorized_user").set({ name }).where("id", "=", user.id).execute();
      return user?.id;
    },
    ofUser: async (c, userId) => {
      const user = await c.var.db
        .selectFrom("authorized_user")
        .select(["email", "removed_at"])
        .where("id", "=", userId)
        .executeTakeFirst();
      return user && { email: user.email, isRemoved: user.removed_at !== null };
    },
    onSeen: async (c, userId, now) => {
      await c.var.db
        .updateTable("authorized_user")
        .set({ last_seen_at: now.toISOString() })
        .where("id", "=", userId)
        .execute();
    },
  },
  clientIpOf: clientIp,
  dayEndOf: (now) => dayEnd(businessDay(now)),
  timeTextOf: shopClock,
  googleClientOf: () => {
    const id = process.env["GOOGLE_CLIENT_ID"];
    const secret = process.env["GOOGLE_CLIENT_SECRET"];
    return id && secret ? { id, secret } : undefined;
  },
  paths: { signIn: "/", googleCallback: "/api/login/google/callback" },
  siteName: "Ferrebress",
  onSessionEnded: (_, { userId, tokenHash }) => events.close(userId, tokenHash),
  limits: {
    ...{ phoneSessionDays, computerSessionDays, confirmationMinutes, freshProofMinutes },
    ...{ passkeyChallengeMinutes, computerCodeSeconds, computerCodesPerNetwork, computerCodesInAll },
    ...{ confirmCodesPerAccount, challengesPerCode },
    ...{ signInFailures, signInFailureMinutes, googleReturnMinutes },
    ...{ fingerprintsPerAccount, fingerprintMinutes, clockToleranceMinutes },
  },
};

export const signin = createSignin(signinSetup);
