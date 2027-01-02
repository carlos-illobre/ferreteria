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
import type {
  CodeRead,
  CodeStep,
  ComputerApproved,
  CodeWait,
  ComputerCode,
  ConfirmCode,
} from "../shared/types";
import {
  approveComputerCode,
  approveConnectCode,
  computerCodeOptions,
  type CodeApprovalBody,
} from "./approveComputerCode";
import { createAttempts } from "./attempts";
import { createChallenges } from "./challenges";
import { newComputerCode, newConnectCode, readComputerCode, waitComputerCode } from "./computerCodeSteps";
import { createComputerCodes } from "./computerCodes";
import { confirmedStep } from "./confirmedStep";
import { approveConfirmCode, newConfirmCode, refuseConfirmCode } from "./confirmCode";
import { confirmByFingerprint, confirmOptions } from "./confirmFingerprint";
import { endUserSessions } from "./endUserSessions";
import { enterComputer } from "./enterComputer";
import { fingerprintOptions } from "./fingerprintOptions";
import { findSession } from "./findSession";
import { finishGoogle, startGoogle } from "./googleSignIn";
import { createGoodFingerprints } from "./goodFingerprints";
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
  // Google: the start (?device=) and the return, which signs in.
  startGoogle: (c: Context<E>) => Promise<Response>;
  finishGoogle: (c: Context<E>) => Promise<Response>;
  // Confirming this session (RF-US-29) with the fingerprint again, on the phone itself.
  // step: what it is for, when only a confirmation given for it will do.
  confirmOptions: (c: Context<E>, step?: string | null) => Promise<PublicKeyCredentialRequestOptionsJSON>;
  confirmByFingerprint: (
    c: Context<E>,
    response: AuthenticationResponseJSON,
  ) => Promise<{ isConfirmed: true }>;
  fingerprintOptions: (c: Context<E>) => Promise<PublicKeyCredentialCreationOptionsJSON>;
  saveFingerprint: (c: Context<E>, response: RegistrationResponseJSON) => Promise<{ isSaved: true }>;
  unlockOptions: (c: Context<E>) => Promise<PublicKeyCredentialRequestOptionsJSON>;
  unlockSession: (c: Context<E>, response: AuthenticationResponseJSON) => Promise<{ isUnlocked: true }>;
  // The computer's code (RF-US-02): the computer's side, then the phone's; neither needs a session.
  newComputerCode: (c: Context<E>) => Promise<ComputerCode>;
  waitComputerCode: (c: Context<E>, wait: { secret: string; after: CodeWait }) => Promise<{ step: CodeStep }>;
  enterComputer: (c: Context<E>, secret: string) => Promise<{ isIn: true }>;
  readComputerCode: (c: Context<E>, code: string) => Promise<CodeRead>;
  computerCodeOptions: (c: Context<E>, code: string) => Promise<PublicKeyCredentialRequestOptionsJSON>;
  approveComputerCode: (c: Context<E>, approval: CodeApprovalBody) => Promise<ComputerApproved>;
  // Connecting a phone to a computer already in (RF-US-06): as the computer's code, but it only signs the phone in.
  newConnectCode: (c: Context<E>) => Promise<ComputerCode>;
  approveConnectCode: (c: Context<E>, approval: CodeApprovalBody) => Promise<ComputerApproved>;
  // Confirming a computer's session (RF-US-29) with the fingerprint on the phone: the computer asks with its session
  // and waits with waitComputerCode; the phone reads it as any code and approves or refuses it.
  newConfirmCode: (c: Context<E>, step?: string | null) => Promise<ConfirmCode>;
  approveConfirmCode: (c: Context<E>, approval: CodeApprovalBody) => Promise<{ isApproved: true }>;
  refuseConfirmCode: (c: Context<E>, code: string) => Promise<{ isRefused: true }>;
  // The step this session last confirmed who acts for, once; null: none in particular.
  takeConfirmedStep: (c: Context<E>) => string | null;
  // Only that session, when it is named; another one stays (S11 NEW-8).
  signOut: (c: Context<E>, ref?: string | null) => Promise<{ isSignedOut: true }>;
  endUserSessions: typeof endUserSessions;
  lastPasskeyAt: typeof lastPasskeyAt;
}

export const createSignin = <E extends SigninEnv>(setup: SigninSetup<E>): Signin<E> => {
  const state: SigninState<E> = {
    setup,
    attempts: createAttempts(setup),
    challenges: createChallenges(setup.limits),
    codes: createComputerCodes(setup),
    fingerprints: createGoodFingerprints(setup),
  };
  return {
    sessionCheck: sessionCheck(setup),
    findSession: (c) => findSession(setup, c),
    tokenHashOf,
    startSession: (c, session) => startSession(setup, c, session),
    startGoogle: (c) => startGoogle(state, c),
    finishGoogle: (c) => finishGoogle(state, c),
    confirmOptions: (c, step = null) => confirmOptions(state, c, step),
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
    newConnectCode: (c) => newConnectCode(state, c),
    approveConnectCode: (c, approval) => approveConnectCode(state, c, approval),
    newConfirmCode: (c, step = null) => newConfirmCode(state, c, step),
    approveConfirmCode: (c, approval) => approveConfirmCode(state, c, approval),
    refuseConfirmCode: (c, code) => refuseConfirmCode(state, c, code),
    takeConfirmedStep: (c) =>
      confirmedStep.take(state.challenges, { tokenHash: tokenHashOf(c), now: setup.clockOf(c) }),
    signOut: (c, ref) => signOut(setup, c, ref),
    endUserSessions,
    lastPasskeyAt,
  };
};
