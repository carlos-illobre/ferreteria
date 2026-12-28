// What createSignin binds to every operation of the fingerprint, Google, the confirmation and the computer's code
// (ADR-0053 §2): the host's setup and the module's own memory, the failed attempts per IP, the WebAuthn challenges
// waiting for their answer, the computer's live codes and each account's good fingerprints of the hour.
// One per createSignin, so a test that builds its own starts with nothing left from another.
import type { Attempts } from "./attempts";
import type { Challenges } from "./challenges";
import type { ComputerCodes } from "./computerCodes";
import type { GoodFingerprints } from "./goodFingerprints";
import type { SigninEnv, SigninSetup } from "./signinSetup";

export interface SigninState<E extends SigninEnv> {
  setup: SigninSetup<E>;
  attempts: Attempts<E>;
  challenges: Challenges;
  codes: ComputerCodes;
  fingerprints: GoodFingerprints<E>;
}
