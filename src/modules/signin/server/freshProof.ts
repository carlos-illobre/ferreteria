// RF-US-33 (RF-US-29; ADR-0047 §8, ADR-0031 §3; audit S1 SRV-1): registering a passkey needs a fresh proof of who
// acts on this session: its sign-in in the last freshProofMinutes (the host's limits), or its
// confirmation while it lasts. So a copied cookie of an unlocked phone cannot add its own fingerprint and confirm
// changes of power with it.
import type { Context } from "hono";
import { SigninError } from "./signinError";
import type { SigninEnv, SigninSetup } from "./signinSetup";
import { stillLasts } from "./stillLasts";
import { tokenHashOf } from "./tokenHashOf";

// A phone's session is only ever made by Google or by the fingerprint that let a computer in (RF-US-02): its creation is
// that proof, as strong as the fingerprint of a confirmation.
export const needFreshProof = async <E extends SigninEnv>(
  setup: SigninSetup<E>,
  c: Context<E>,
): Promise<void> => {
  const session = await setup
    .dbOf(c)
    .selectFrom("session")
    .select("created_at")
    .where("token_hash", "=", tokenHashOf(c))
    .executeTakeFirstOrThrow();
  const freshMs = setup.limits.freshProofMinutes * 60 * 1000;
  const isJustIn = stillLasts(Date.parse(session.created_at) + freshMs, freshMs, setup.clockOf(c));
  if (isJustIn || c.var.session.isConfirmed) return;
  throw new SigninError(403, "fresh_sign_in_needed", "Sign in with Google again to register a fingerprint.");
};
