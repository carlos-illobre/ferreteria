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
import type { CodeReader } from "./computerCodes";
import { fingerprintCheck } from "./fingerprintCheck";
import { limitedAttempt } from "./limitedAttempt";
import { phoneSession, type PhoneSession } from "./phoneSession";
import { SigninError } from "./signinError";
import type { SigninEnv } from "./signinSetup";
import type { SigninState } from "./signinState";

const readerOf = async <E extends SigninEnv>(
  { setup }: SigninState<E>,
  c: Context<E>,
  code: string,
): Promise<[PhoneSession, CodeReader]> => {
  const session = await phoneSession(setup, c);
  return [session, { code, sessionHash: session.tokenHash, now: setup.clockOf(c) }];
};

export const computerCodeOptions = <E extends SigninEnv>(
  state: SigninState<E>,
  c: Context<E>,
  code: string,
): Promise<PublicKeyCredentialRequestOptionsJSON> =>
  limitedAttempt(state.attempts, c, async () => {
    const [session, reader] = await readerOf(state, c, code);
    // Only for a code this phone read; a challenge asked before no longer serves.
    state.codes.takeChallenge(reader);
    const options = await fingerprintCheck.request(state.setup, c, session.userId);
    if (!options)
      throw new SigninError(409, "no_fingerprint", "Register the fingerprint on this phone first.");
    state.codes.ask(reader, options.challenge);
    return options;
  });

export const approveComputerCode = <E extends SigninEnv>(
  state: SigninState<E>,
  c: Context<E>,
  { code, assertion }: { code: string; assertion: AuthenticationResponseJSON },
): Promise<{ isApproved: true }> =>
  limitedAttempt(state.attempts, c, async () => {
    const { setup, codes } = state;
    const [session, reader] = await readerOf(state, c, code);
    const challenge = codes.takeChallenge(reader);
    const counter = await fingerprintCheck.verify(
      { setup, c },
      { userId: session.userId, response: assertion },
      challenge,
    );
    if (counter === undefined)
      throw new SigninError(403, "fingerprint_rejected", "The fingerprint was not accepted.");
    await fingerprintCheck.save({ setup, c }, session, { passkeyId: assertion.id, counter });
    codes.approve(reader, session.userId);
    return { isApproved: true as const };
  });
