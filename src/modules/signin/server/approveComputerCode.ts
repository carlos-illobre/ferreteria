// RF-US-02 (ADR-0031 §4 step 2, CU-01 «entrar en la laptop»): the phone that read the computer's code puts the
// fingerprint to approve it. The server gives a challenge kept with that code (it expires with it) and checks the
// phone's answer before letting the computer in: a missing, reused or foreign answer is refused and counts as a
// failed attempt. A good one also unlocks the phone for the day (RF-US-09). Without a registered fingerprint there is
// nothing to approve with (409). Approving a code to confirm who acts (confirmCode.ts) shares the challenge and the
// check, never the purpose: each operation refuses a code of the other.
import type { Context } from "hono";
import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/server";
import type { CodePurpose } from "../shared/types";
import type { CodeReader, CodeSession } from "./codeEntry";
import { fingerprintCheck } from "./fingerprintCheck";
import { limitedAttempt } from "./limitedAttempt";
import { phoneSession, type PhoneSession } from "./phoneSession";
import { SigninError } from "./signinError";
import type { SigninEnv } from "./signinSetup";
import type { SigninState } from "./signinState";

// The phone session of this request, as who reads that code now.
export const codeReader = async <E extends SigninEnv>(
  { setup }: SigninState<E>,
  c: Context<E>,
  code: string,
): Promise<[PhoneSession, CodeReader]> => {
  const session = await phoneSession(setup, c);
  const { tokenHash, userId } = session;
  return [session, { code, sessionHash: tokenHash, userId, now: setup.clockOf(c) }];
};

export const computerCodeOptions = <E extends SigninEnv>(
  state: SigninState<E>,
  c: Context<E>,
  code: string,
): Promise<PublicKeyCredentialRequestOptionsJSON> =>
  limitedAttempt(state.attempts, c, async () => {
    const [session, reader] = await codeReader(state, c, code);
    // Only for a code this phone read; a challenge asked before no longer serves.
    state.codes.takeChallenge(reader);
    const options = await fingerprintCheck.request(state.setup, c, session.userId);
    if (!options)
      throw new SigninError(409, "no_fingerprint", "Register the fingerprint on this phone first.");
    state.codes.ask(reader, options.challenge);
    return options;
  });

export interface CodeApprovalBody {
  code: string;
  assertion: AuthenticationResponseJSON;
}

// The fresh fingerprint for a code of that purpose this phone read: who approves it and the session it confirms.
export const checkedApproval = async <E extends SigninEnv>(
  { state, c }: { state: SigninState<E>; c: Context<E> },
  { code, assertion }: CodeApprovalBody,
  purpose: CodePurpose,
): Promise<{ reader: CodeReader; confirms: CodeSession | null }> => {
  const { setup, codes } = state;
  const [session, reader] = await codeReader(state, c, code);
  const { challenge, confirms } = codes.takeFor(reader, purpose);
  const answer = { userId: session.userId, response: assertion };
  const counter = await fingerprintCheck.verify({ setup, c }, answer, challenge);
  if (counter === undefined)
    throw new SigninError(403, "fingerprint_rejected", "The fingerprint was not accepted.");
  await fingerprintCheck.save({ setup, c }, session, { passkeyId: assertion.id, counter });
  return { reader, confirms };
};

export const approveComputerCode = <E extends SigninEnv>(
  state: SigninState<E>,
  c: Context<E>,
  body: CodeApprovalBody,
): Promise<{ isApproved: true }> =>
  limitedAttempt(state.attempts, c, async () => {
    const { reader } = await checkedApproval({ state, c }, body, "enter");
    state.codes.approve(reader);
    return { isApproved: true as const };
  });
