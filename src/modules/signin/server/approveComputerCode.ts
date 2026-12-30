// RF-US-02 (ADR-0031 §4 step 2, CU-01 «entrar en la laptop»): a fingerprint approves the computer's code. It takes no
// session on the phone, whatever its state: the passkey says who puts it, and a valid one lets the computer in while its
// Google account is authorized, nothing more. The server gives a challenge kept with that code (it goes with it) and
// checks the answer before letting the computer in: a missing, reused or foreign one is refused and counts as a failed
// attempt. The same fingerprint signs its owner in on the phone that put it, as any phone session (RF-US-09): the one it
// had, unlocked for the day, or a new one for this browser. A session of someone else there stays as it was: nobody is
// swapped on a phone in use. Without the computer (a code that ran out) nobody gets in on the phone either.
// Approving a code to confirm who acts (confirmCode.ts) shares the challenge and the check, never the purpose: each
// operation refuses a code of the other.
import type { Context } from "hono";
import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/server";
import type { CodePurpose, ComputerApproved } from "../shared/types";
import type { CodeAt, CodeSession } from "./codeEntry";
import { endedFromAhead } from "./endedFromAhead";
import { fingerprintCheck } from "./fingerprintCheck";
import { limitedAttempt } from "./limitedAttempt";
import { phoneSession, type PhoneSession } from "./phoneSession";
import { SigninError } from "./signinError";
import type { SigninEnv } from "./signinSetup";
import type { SigninState } from "./signinState";
import { startSession } from "./startSession";
import { tokenHashOf } from "./tokenHashOf";

// The session of the phone that has the code in front, if it has one (locked or not).
export const phoneSessionIfAny = <E extends SigninEnv>(
  { setup }: SigninState<E>,
  c: Context<E>,
): Promise<PhoneSession | undefined> => phoneSession(setup, c).catch(() => undefined);

// With a session, its person's passkeys (none registered: 409, the phone registers it first); without one, whichever
// this phone has.
export const computerCodeOptions = <E extends SigninEnv>(
  state: SigninState<E>,
  c: Context<E>,
  code: string,
): Promise<PublicKeyCredentialRequestOptionsJSON> =>
  limitedAttempt(state.attempts, c, async () => {
    const { setup, codes } = state;
    const session = await phoneSessionIfAny(state, c);
    const options = session
      ? await fingerprintCheck.request(setup, c, session.userId)
      : await fingerprintCheck.requestOfAnyone(c);
    if (!options)
      throw new SigninError(409, "no_fingerprint", "Register the fingerprint on this phone first.");
    codes.ask({ code, now: setup.clockOf(c) }, options.challenge);
    return options;
  });

export interface CodeApprovalBody {
  code: string;
  assertion: AuthenticationResponseJSON;
}

// The challenge the answer says it signed; the check of the signature then proves it.
const answeredIn = ({ response }: AuthenticationResponseJSON): string => {
  try {
    const client = JSON.parse(Buffer.from(response.clientDataJSON, "base64url").toString()) as object;
    return String((client as { challenge?: unknown }).challenge);
  } catch {
    return "";
  }
};

const rejected = (): SigninError =>
  new SigninError(403, "fingerprint_rejected", "The fingerprint was not accepted.");

interface Putting<E extends SigninEnv> {
  state: SigninState<E>;
  c: Context<E>;
}

interface Proved {
  userId: string;
  email: string;
  counter: number;
}

// Whose fingerprint it is, once it is proved, and only if the host still has the account.
const provedOwner = async <E extends SigninEnv>(
  { state: { setup }, c }: Putting<E>,
  response: AuthenticationResponseJSON,
  challenge: string | undefined,
): Promise<Proved> => {
  const userId = await fingerprintCheck.ownerOf(setup, c, response.id);
  if (!userId) throw rejected();
  const counter = await fingerprintCheck.verify({ setup, c }, { userId, response }, challenge);
  if (counter === undefined) throw rejected();
  const account = await setup.accounts.ofUser(c, userId);
  if (!account || account.isRemoved)
    throw new SigninError(403, "account_not_authorized", "This account is not authorized.");
  return { userId, email: account.email, counter };
};

// The person is left in the context, so whatever reads the request once it ends (an audit, ADR-0050 §4) knows who
// approved or was refused; a fingerprint not proved names only the phone's session, if there is one.
const putFingerprint = async <E extends SigninEnv>(
  putting: Putting<E>,
  assertion: AuthenticationResponseJSON,
  challenge: string | undefined,
): Promise<string> => {
  const { c, state } = putting;
  const session = await phoneSessionIfAny(state, c);
  const { userId, email, counter } = await provedOwner(putting, assertion, challenge);
  const own = session?.userId === userId ? session : undefined;
  if (!own) c.set("session", { userId, email, device: "phone", isConfirmed: false, ref: null });
  state.fingerprints.add(c, userId);
  const checked = { passkeyId: assertion.id, counter };
  await fingerprintCheck.save({ setup: state.setup, c }, own ?? { userId }, checked);
  return userId;
};

// Also a computer's session (a browser with a fingerprint reader): it is somebody's, and it is not replaced.
const whoIsIn = async <E extends SigninEnv>({ state: { setup }, c }: Putting<E>): Promise<string | null> => {
  const now = setup.clockOf(c);
  const session = await setup
    .dbOf(c)
    .selectFrom("session")
    .select(["user_id", "device", "expires_at"])
    .where("token_hash", "=", tokenHashOf(c))
    .where("expires_at", ">", now.toISOString())
    .executeTakeFirst();
  return session && !(await endedFromAhead.session(setup, c, session)) ? session.user_id : null;
};

export interface CheckedApproval {
  at: CodeAt;
  userId: string;
  confirms: CodeSession | null;
  // Whose live session this browser had, locked or not; null: nobody's.
  whoWasIn: string | null;
}

// A fresh fingerprint for that very code, of that purpose: who puts it, and the session it confirms.
export const checkedApproval = async <E extends SigninEnv>(
  putting: Putting<E>,
  { code, assertion }: CodeApprovalBody,
  purpose: CodePurpose,
): Promise<CheckedApproval> => {
  const { setup, codes } = putting.state;
  const at = { code, now: setup.clockOf(putting.c) };
  const { challenge, confirms } = codes.takeFor(at, { purpose, answered: answeredIn(assertion) });
  const whoWasIn = await whoIsIn(putting);
  return { at, confirms, whoWasIn, userId: await putFingerprint(putting, assertion, challenge) };
};

// Whose fingerprint it was signs in on this phone, unless somebody is in already: who was in stays.
const phoneIn = async <E extends SigninEnv>(
  { state, c }: Putting<E>,
  { userId, whoWasIn }: CheckedApproval,
): Promise<ComputerApproved["phone"]> => {
  if (whoWasIn !== null) return whoWasIn === userId ? "in" : "other";
  await startSession(state.setup, c, { userId, device: "phone" });
  return "entered";
};

export const approveComputerCode = <E extends SigninEnv>(
  state: SigninState<E>,
  c: Context<E>,
  body: CodeApprovalBody,
): Promise<ComputerApproved> =>
  limitedAttempt(state.attempts, c, async () => {
    const checked = await checkedApproval({ state, c }, body, "enter");
    state.codes.approve(checked.at, checked.userId);
    return { isApproved: true, phone: await phoneIn({ state, c }, checked) };
  });

// RF-US-06: connecting this phone to a computer already in only signs the phone in. One where somebody else is in is not
// connected: nobody is swapped on a phone in use.
export const approveConnectCode = <E extends SigninEnv>(
  state: SigninState<E>,
  c: Context<E>,
  body: CodeApprovalBody,
): Promise<ComputerApproved> =>
  limitedAttempt(state.attempts, c, async () => {
    const checked = await checkedApproval({ state, c }, body, "connect");
    if (checked.whoWasIn !== null && checked.whoWasIn !== checked.userId)
      throw new SigninError(403, "phone_of_other_account", "Somebody else is signed in on this phone.");
    state.codes.approve(checked.at, checked.userId);
    return { isApproved: true, phone: await phoneIn({ state, c }, checked) };
  });
