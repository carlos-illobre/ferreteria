// What createSignin binds to every operation of the fingerprint, Google and the confirmation (ADR-0053 §2): the host's
// setup and the module's own memory, the failed attempts per IP and the WebAuthn challenges waiting for their answer.
// One per createSignin, so a test that builds its own starts with nothing left from another.
import type { Attempts } from "./attempts";
import type { Challenges } from "./challenges";
import type { SigninEnv, SigninSetup } from "./signinSetup";

export interface SigninState<E extends SigninEnv> {
  setup: SigninSetup<E>;
  attempts: Attempts<E>;
  challenges: Challenges;
}
