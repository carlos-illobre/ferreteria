// What sign-in exchanges with the client (CU-01, ADR-0031): the device, how a return from Google ended and the
// computer's code.
import type { InferOutput } from "valibot";
import type { codeWaitSchema, deviceSchema } from "./schemas";

export type Device = InferOutput<typeof deviceSchema>;

// How the return from Google ended, in ?google= of the sign-in page: in, an account nobody authorized (CU-01 step 2),
// too many failed attempts from this address (ADR-0031 §8), or anything else (cancelled, a forged answer).
export type GoogleResult = "in" | "denied" | "limited" | "failed";

// RF-US-29 (ADR-0047 §8): how confirming with Google ended, back on the screen that asked (?google=<result>): this
// session may make changes of power now; Google came back with another account; or it could not confirm.
export type GoogleConfirmResult = "confirmed" | "otherAccount" | "notConfirmed";

// RF-US-02 (ADR-0031 §4): the computer's new code, for its QR; the secret only this computer keeps; how many
// seconds it lasts.
export interface ComputerCode {
  code: string;
  secret: string;
  seconds: number;
}

// RF-US-02 (ADR-0031 §4): the computer that asked for the code the phone read, for its owner to check it is theirs
// before the fingerprint: its browser and system as the computer says them (null: unknown), when it asked, as the
// host's clock says it («10:42»), and whether it is on the same network as the phone.
export interface CodeComputer {
  browser: string | null;
  system: string | null;
  askedAt: string;
  isSameNetwork: boolean;
}

// Where the computer's code is: the phone read it, its owner approved it with the fingerprint, or it no longer
// serves (it expired, or this computer asked for another one).
export type CodeStep = "read" | "approved" | "expired";

export type CodeWait = InferOutput<typeof codeWaitSchema>["after"];
