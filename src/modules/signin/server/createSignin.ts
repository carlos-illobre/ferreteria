// The module plugged into a host (ADR-0053 §2): createSignin(setup) gives the operations with the host's setup and
// the module's own memory (the failed attempts, the WebAuthn challenges, the computer's codes) bound. The host creates it once and mounts
// one route per operation.
import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
} from "@simplewebauthn/server";
import type { Context, MiddlewareHandler } from "hono";
import type { CodeComputer, CodeStep, CodeWait, ComputerCode } from "../shared/types";
import { approveComputerCode, computerCodeOptions } from "./approveComputerCode";
import { createAttempts } from "./attempts";
import { createChallenges } from "./challenges";
import { newComputerCode, readComputerCode, waitComputerCode } from "./computerCodeSteps";
import { createComputerCodes } from "./computerCodes";
import { confirmByFingerprint, confirmOptions } from "./confirmFingerprint";
import { endUserSessions } from "./endUserSessions";
import { enterComputer } from "./enterComputer";
import { fingerprintOptions } from "./fingerprintOptions";
import { findSession } from "./findSession";
import { startConfirm } from "./googleConfirm";
import { finishGoogle, startGoogle } from "./googleSignIn";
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

export interface Signin<E extends SigninEnv> {
  sessionCheck: MiddlewareHandler<E>;
  findSession: (c: Context<E>) => Promise<SignedInSession | undefined>;
  tokenHashOf: (c: Context<E>) => string;
  // For the operations that end in a session: Google and the computer's code.
  startSession: (c: Context<E>, session: NewSession) => Promise<void>;
  // Google: the start (?device=) and the return, which signs in or ends a confirmation.
  startGoogle: (c: Context<E>) => Promise<Response>;
  finishGoogle: (c: Context<E>) => Promise<Response>;
  // Confirming this session (RF-US-29): Google again, or the fingerprint again.
  startConfirm: (c: Context<E>, back: string) => Promise<{ url: string }>;
  confirmOptions: (c: Context<E>) => Promise<PublicKeyCredentialRequestOptionsJSON>;
  confirmByFingerprint: (
    c: Context<E>,
    response: AuthenticationResponseJSON,
  ) => Promise<{ isConfirmed: true }>;
  fingerprintOptions: (c: Context<E>) => Promise<PublicKeyCredentialCreationOptionsJSON>;
  saveFingerprint: (c: Context<E>, response: RegistrationResponseJSON) => Promise<{ isSaved: true }>;
  unlockOptions: (c: Context<E>) => Promise<PublicKeyCredentialRequestOptionsJSON>;
  unlockSession: (c: Context<E>, response: AuthenticationResponseJSON) => Promise<{ isUnlocked: true }>;
  // The computer's code (RF-US-02): the computer's side without session, then the phone's, locked or not.
  newComputerCode: (c: Context<E>) => Promise<ComputerCode>;
  waitComputerCode: (c: Context<E>, wait: { secret: string; after: CodeWait }) => Promise<{ step: CodeStep }>;
  enterComputer: (c: Context<E>, secret: string) => Promise<{ isIn: true }>;
  readComputerCode: (c: Context<E>, code: string) => Promise<{ computer: CodeComputer }>;
  computerCodeOptions: (c: Context<E>, code: string) => Promise<PublicKeyCredentialRequestOptionsJSON>;
  approveComputerCode: (
    c: Context<E>,
    approval: { code: string; assertion: AuthenticationResponseJSON },
  ) => Promise<{ isApproved: true }>;
  signOut: (c: Context<E>) => Promise<{ isSignedOut: true }>;
  endUserSessions: typeof endUserSessions;
  lastPasskeyAt: typeof lastPasskeyAt;
}

export const createSignin = <E extends SigninEnv>(setup: SigninSetup<E>): Signin<E> => {
  const state: SigninState<E> = {
    setup,
    attempts: createAttempts(setup),
    challenges: createChallenges(setup.limits),
    codes: createComputerCodes(setup),
  };
  return {
    sessionCheck: sessionCheck(setup),
    findSession: (c) => findSession(setup, c),
    tokenHashOf,
    startSession: (c, session) => startSession(setup, c, session),
    startGoogle: (c) => startGoogle(state, c),
    finishGoogle: (c) => finishGoogle(state, c),
    startConfirm: (c, back) => startConfirm(state, c, back),
    confirmOptions: (c) => confirmOptions(state, c),
    confirmByFingerprint: (c, response) => confirmByFingerprint(state, c, response),
    fingerprintOptions: (c) => fingerprintOptions(state, c),
    saveFingerprint: (c, response) => saveFingerprint(state, c, response),
    unlockOptions: (c) => unlockOptions(state, c),
    unlockSession: (c, response) => unlockSession(state, c, response),
    newComputerCode: (c) => newComputerCode(state, c),
    waitComputerCode: (c, wait) => waitComputerCode(state, c, wait),
    enterComputer: (c, secret) => enterComputer(state, c, secret),
    readComputerCode: (c, code) => readComputerCode(state, c, code),
    computerCodeOptions: (c, code) => computerCodeOptions(state, c, code),
    approveComputerCode: (c, approval) => approveComputerCode(state, c, approval),
    signOut: (c) => signOut(setup, c),
    endUserSessions,
    lastPasskeyAt,
  };
};
