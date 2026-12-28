// What the host gives the module once, when it plugs it in (ADR-0053 §2), and what every request with a session
// finds in its context: who asks, on which device, whether this session proved who acts a moment ago (RF-US-29), and
// the session's ref, which names it for an audit and opens nothing (ADR-0050 §4; null only on a session older than it).
import type { Context } from "hono";
import type { Kysely } from "kysely";
import type { Device } from "../shared/types";
import type { SigninTables } from "./tables";

export interface SignedInSession {
  userId: string;
  email: string;
  device: Device;
  isConfirmed: boolean;
  // How it was confirmed (the fingerprint on this device, or on the person's phone for this computer; null: before its
  // method was kept) and until when, for an audit; only while isConfirmed.
  confirmation?: { method: "fingerprint" | "phone" | null; until: string };
  ref: string | null;
}

// What the host's context type must include: sessionCheck sets it.
export interface SigninEnv {
  Variables: { session: SignedInSession };
}

// The accounts are the host's: the module asks for them by these functions and keeps none.
export interface SigninAccounts<E extends SigninEnv> {
  // The id of the authorized, active account with that verified email, or undefined; the host may keep the name.
  ofGoogle: (c: Context<E>, google: { email: string; name: string | null }) => Promise<string | undefined>;
  ofUser: (c: Context<E>, userId: string) => Promise<{ email: string; isRemoved: boolean } | undefined>;
  // Someone signed in or put the fingerprint.
  onSeen: (c: Context<E>, userId: string, now: Date) => Promise<void>;
}

// The numbers that guard the sign-in (defaultSigninLimits): fixed in the host's code, never from a screen.
export interface SigninLimits {
  // RF-US-05: days a phone's session (and its cookie) lasts; RF-US-09: days a computer's lasts at most.
  phoneSessionDays: number;
  computerSessionDays: number;
  // RF-US-29: minutes a confirmation lets this session change power.
  confirmationMinutes: number;
  // RF-US-33: minutes after signing in with Google in which a fingerprint may be registered.
  freshProofMinutes: number;
  // Minutes a passkey challenge waits for its answer.
  passkeyChallengeMinutes: number;
  // RF-US-02: seconds the computer's code lasts unread; live codes per network and in all.
  computerCodeSeconds: number;
  computerCodesPerNetwork: number;
  computerCodesInAll: number;
  // RF-US-29: live codes to confirm who acts that one account may hold, over all its computers.
  confirmCodesPerAccount: number;
  // RF-US-02: fingerprint challenges one code may have waiting (phones asking at once).
  challengesPerCode: number;
  // Failed attempts from one IP within signInFailureMinutes before the sign-in refuses it.
  signInFailures: number;
  signInFailureMinutes: number;
  // Minutes the clock may be corrected backwards without ending the sessions opened, or the phones unlocked, just before.
  clockToleranceMinutes: number;
  // Good fingerprints one account may put, or register, in fingerprintMinutes: each leaves something saved.
  fingerprintsPerAccount: number;
  fingerprintMinutes: number;
  // Minutes to come back from Google.
  googleReturnMinutes: number;
}

export interface SigninSetup<E extends SigninEnv> {
  dbOf: (c: Context<E>) => Kysely<SigninTables>;
  clockOf: (c: Context<E>) => Date;
  // Milliseconds that really passed since any fixed moment, whatever is done to the clock (performance.now): the limit of
  // failed attempts counts with it.
  elapsedMsOf: (c: Context<E>) => number;
  // The id of a new session's ref (the host's ids; ADR-0050 §4: it names the session and opens nothing).
  newId: (now: Date) => string;
  accounts: SigninAccounts<E>;
  // The client's IP as the host's proxy reports it.
  clientIpOf: (c: Context<E>) => string;
  // Until when a phone stays unlocked: the end of the local day (RF-US-09).
  dayEndOf: (now: Date) => Date;
  // The time the phone shows for the computer that asked for a code («10:42»).
  timeTextOf: (now: Date) => string;
  // The OAuth client, read on use; undefined: 503 google_not_configured.
  googleClientOf: (c: Context<E>) => { id: string; secret: string } | undefined;
  // The sign-in page and where Google comes back.
  paths: { signIn: string; googleCallback: string };
  // The name the phone shows when registering the fingerprint.
  siteName: string;
  // On sign out (close that device's open channels).
  onSessionEnded: (c: Context<E>, ended: { userId: string; tokenHash: string }) => void;
  limits: SigninLimits;
}
