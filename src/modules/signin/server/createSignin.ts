// The module plugged into a host (ADR-0053 §2): createSignin(setup) gives the operations with the host's setup
// bound. The host creates it once and mounts one route per operation.
import type { Context, MiddlewareHandler } from "hono";
import { endUserSessions } from "./endUserSessions";
import { findSession } from "./findSession";
import { lastPasskeyAt } from "./lastPasskeyAt";
import { sessionCheck } from "./sessionCheck";
import type { SignedInSession, SigninEnv, SigninSetup } from "./signinSetup";
import { signOut } from "./signOut";
import { startSession, type NewSession } from "./startSession";
import { tokenHashOf } from "./tokenHashOf";

export interface Signin<E extends SigninEnv> {
  sessionCheck: MiddlewareHandler<E>;
  findSession: (c: Context<E>) => Promise<SignedInSession | undefined>;
  tokenHashOf: (c: Context<E>) => string;
  // For the operations that end in a session: Google and the computer's code.
  startSession: (c: Context<E>, session: NewSession) => Promise<void>;
  signOut: (c: Context<E>) => Promise<{ isSignedOut: true }>;
  endUserSessions: typeof endUserSessions;
  lastPasskeyAt: typeof lastPasskeyAt;
}

export const createSignin = <E extends SigninEnv>(setup: SigninSetup<E>): Signin<E> => ({
  sessionCheck: sessionCheck(setup),
  findSession: (c) => findSession(setup, c),
  tokenHashOf,
  startSession: (c, session) => startSession(setup, c, session),
  signOut: (c) => signOut(setup, c),
  endUserSessions,
  lastPasskeyAt,
});
