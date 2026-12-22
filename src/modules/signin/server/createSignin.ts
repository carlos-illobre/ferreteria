// The module plugged into a host (ADR-0053 §2): createSignin(setup) gives the operations with the host's setup and
// the module's own memory (the failed attempts, the WebAuthn challenges) bound. The host creates it once and mounts
// one route per operation.
import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
} from "@simplewebauthn/server";
import type { Context, MiddlewareHandler } from "hono";
import { createAttempts, type Attempts } from "./attempts";
import { createChallenges, type Challenges } from "./challenges";
import { endUserSessions } from "./endUserSessions";
import { fingerprintOptions } from "./fingerprintOptions";
import { findSession } from "./findSession";
import { lastPasskeyAt } from "./lastPasskeyAt";
import { saveFingerprint } from "./saveFingerprint";
import { sessionCheck } from "./sessionCheck";
import type { SignedInSession, SigninEnv, SigninSetup } from "./signinSetup";
import type { SigninState } from "./signinState";
import { signOut } from "./signOut";
import { startSession, type NewSession } from "./startSession";
import { tokenHashOf } from "./tokenHashOf";
import { unlockOptions } from "./unlockOptions";
import { unlockSession } from "./unlockSession";

// The memory the host's own Google, confirmation and computer's code still use (with fingerprintCheck,
// limitedAttempt and phoneSession of this folder), until cards L4 and L5 of docs/plan/construccion.md bring those
// operations into the module.
export interface SigninPieces<E extends SigninEnv> {
  attempts: Attempts<E>;
  challenges: Challenges;
}

export interface Signin<E extends SigninEnv> {
  sessionCheck: MiddlewareHandler<E>;
  findSession: (c: Context<E>) => Promise<SignedInSession | undefined>;
  tokenHashOf: (c: Context<E>) => string;
  // For the operations that end in a session: Google and the computer's code.
  startSession: (c: Context<E>, session: NewSession) => Promise<void>;
  fingerprintOptions: (c: Context<E>) => Promise<PublicKeyCredentialCreationOptionsJSON>;
  saveFingerprint: (c: Context<E>, response: RegistrationResponseJSON) => Promise<{ isSaved: true }>;
  unlockOptions: (c: Context<E>) => Promise<PublicKeyCredentialRequestOptionsJSON>;
  unlockSession: (c: Context<E>, response: AuthenticationResponseJSON) => Promise<{ isUnlocked: true }>;
  signOut: (c: Context<E>) => Promise<{ isSignedOut: true }>;
  endUserSessions: typeof endUserSessions;
  lastPasskeyAt: typeof lastPasskeyAt;
  pieces: SigninPieces<E>;
}

export const createSignin = <E extends SigninEnv>(setup: SigninSetup<E>): Signin<E> => {
  const state: SigninState<E> = {
    setup,
    attempts: createAttempts(setup),
    challenges: createChallenges(setup.limits),
  };
  return {
    sessionCheck: sessionCheck(setup),
    findSession: (c) => findSession(setup, c),
    tokenHashOf,
    startSession: (c, session) => startSession(setup, c, session),
    fingerprintOptions: (c) => fingerprintOptions(state, c),
    saveFingerprint: (c, response) => saveFingerprint(state, c, response),
    unlockOptions: (c) => unlockOptions(state, c),
    unlockSession: (c, response) => unlockSession(state, c, response),
    signOut: (c) => signOut(setup, c),
    endUserSessions,
    lastPasskeyAt,
    pieces: { attempts: state.attempts, challenges: state.challenges },
  };
};
