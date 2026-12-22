// RF-US-02 (ADR-0031 §4 step 2, CU-01 «entrar en la laptop»): the phone that read the computer's code puts the
// fingerprint to approve it. The server gives a challenge kept with that code (it expires with it) and checks the
// phone's answer before letting the computer in: a missing, reused or foreign answer is refused and counts as a
// failed attempt. A good one also unlocks the phone for the day (RF-US-09). Without a registered fingerprint there is
// nothing to approve with (409).
import type { Context } from "hono";
import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/server";
import type { AppEnv } from "@backend/app/appEnv";
import { ApiError } from "@modules/request-guard/server/apiError";
import { computerCodes, type CodeReader } from "./computerCodes";
import { fingerprintCheck } from "./fingerprintCheck";
import { limitedAttempt } from "./limitedAttempt";
import { phoneSession, type PhoneSession } from "./phoneSession";

const readerOf = async (c: Context<AppEnv>, code: string): Promise<[PhoneSession, CodeReader]> => {
  const session = await phoneSession(c);
  return [session, { code, sessionHash: session.tokenHash, now: c.var.clock() }];
};

export const computerCodeOptions = (
  c: Context<AppEnv>,
  code: string,
): Promise<PublicKeyCredentialRequestOptionsJSON> =>
  limitedAttempt(c, async () => {
    const [session, reader] = await readerOf(c, code);
    // Only for a code this phone read; a challenge asked before no longer serves.
    computerCodes.takeChallenge(reader);
    const options = await fingerprintCheck.request(c, session.userId);
    if (!options) throw new ApiError(409, "no_fingerprint", "Register the fingerprint on this phone first.");
    computerCodes.ask(reader, options.challenge);
    return options;
  });

export const approveComputerCode = (
  c: Context<AppEnv>,
  { code, assertion }: { code: string; assertion: AuthenticationResponseJSON },
): Promise<{ isApproved: true }> =>
  limitedAttempt(c, async () => {
    const [session, reader] = await readerOf(c, code);
    const challenge = computerCodes.takeChallenge(reader);
    const counter = await fingerprintCheck.verify(
      c,
      { userId: session.userId, response: assertion },
      challenge,
    );
    if (counter === undefined)
      throw new ApiError(403, "fingerprint_rejected", "The fingerprint was not accepted.");
    await fingerprintCheck.save(c, session, { passkeyId: assertion.id, counter });
    computerCodes.approve(reader, session.userId);
    return { isApproved: true as const };
  });
