// RF-US-33 (RF-US-29; ADR-0047 §8, ADR-0031 §3; audit S1 SRV-1): registering a passkey needs a fresh proof of who
// acts on this session: its sign-in with Google in the last freshProofMinutes (securityLimits), or its confirmation while it lasts. So a
// copied cookie of an unlocked phone cannot add its own fingerprint and confirm changes of power with it.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { ApiError } from "@modules/request-guard/server/apiError";
import { securityLimits } from "@shared/security/securityLimits";
import { requestTokenHash } from "./confirmSession";

const googleMs = securityLimits.freshProofMinutes * 60 * 1000;

// A phone's session is only ever made by Google: its creation is that sign-in.
export const needFreshProof = async (c: Context<AppEnv>): Promise<void> => {
  const session = await c.var.db
    .selectFrom("session")
    .select("created_at")
    .where("token_hash", "=", requestTokenHash(c))
    .executeTakeFirstOrThrow();
  const now = c.var.clock();
  const isFromGoogle = now.getTime() < new Date(session.created_at).getTime() + googleMs;
  if (isFromGoogle || c.var.session.isConfirmed) return;
  throw new ApiError(403, "fresh_sign_in_needed", "Sign in with Google again to register a fingerprint.");
};
