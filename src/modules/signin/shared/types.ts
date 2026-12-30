// What sign-in exchanges with the client (CU-01, ADR-0031): the device, how a return from Google ended and the
// computer's code.
import type { InferOutput } from "valibot";
import type { codeWaitSchema, deviceSchema } from "./schemas";

export type Device = InferOutput<typeof deviceSchema>;

// How the return from Google ended, in ?google= of the sign-in page: in, an account nobody authorized (CU-01 step 2),
// too many failed attempts from this address (ADR-0031 §8), or anything else (cancelled, a forged answer).
export type GoogleResult = "in" | "denied" | "limited" | "failed";

// RF-US-02 (ADR-0031 §4): the computer's new code, for its QR; the secret only this computer keeps; how many
// seconds it lasts.
export interface ComputerCode {
  code: string;
  secret: string;
  seconds: number;
}

// RF-US-29 (ADR-0047 §8): the code a computer already in shows to confirm who acts on it; whether the person has any
// fingerprint registered, which is what the phone approves it with.
export interface ConfirmCode extends ComputerCode {
  hasFingerprint: boolean;
}

// What a code is for: letting a computer in, confirming who acts on a computer already in, or connecting a phone to it,
// which only signs the phone in. The server says it when the code is asked for, and a code of one purpose never serves
// for another.
export type CodePurpose = "enter" | "confirm" | "connect";

// RF-US-02 (ADR-0031 §4): the computer that asked for the code the phone read, for its owner to check it is theirs
// before the fingerprint: its browser and system as the computer says them (null: unknown), when it asked, as the
// host's clock says it («10:42»), whether it is on the same network as the phone, and what for.
export interface CodeComputer {
  browser: string | null;
  system: string | null;
  askedAt: string;
  isSameNetwork: boolean;
  purpose: CodePurpose;
}

// What the phone that reads a code learns: that computer, and whether the phone has a session, locked or not.
export interface CodeRead {
  computer: CodeComputer;
  isSignedIn: boolean;
}

// What approving a computer, or connecting a phone to it, leaves the phone (RF-US-02): it was in as that person, it just came in, or it has someone
// else's session, which stays.
export type PhoneAfter = "in" | "entered" | "other";
export interface ComputerApproved {
  isApproved: true;
  phone: PhoneAfter;
}

// Where the computer's code is: the phone read it, its owner approved it with the fingerprint, or it no longer
// serves (it expired, or this computer asked for another one). A code to confirm also ends when its owner refuses it
// on the phone, or when a phone with another account reads it.
export type CodeStep = "read" | "approved" | "expired" | "refused" | "otherAccount";

export type CodeWait = InferOutput<typeof codeWaitSchema>["after"];
