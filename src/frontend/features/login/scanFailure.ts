// RF-US-02, RF-US-29 on the phone: why the computer did not go in (or its change was not confirmed), by the server's
// answer: offline, a code that no longer serves or is no computer's code, one of a computer with another account, a phone without session, a fingerprint refused, a phone with no fingerprint
// registered (which is offered to register right there), too many attempts; anything else. A fingerprint the
// user cancelled says nothing: they know.
import type { CodePurpose } from "@modules/signin/shared/types";
import { HttpError } from "@lib/http/HttpError";
import { fingerprintFailure } from "./fingerprintFailure";
import { offerFingerprint } from "./fingerprintOffer";
import { signInNotice, type SignInProblem } from "./signInNotice";

type ScanProblem = SignInProblem | "noFingerprint";

const byStatus: Record<number, ScanProblem> = {
  0: "offline",
  400: "code",
  401: "phone",
  403: "fingerprint",
  409: "noFingerprint",
  410: "code",
  429: "limited",
};

const scanFailure = (error: unknown): ScanProblem | null => {
  if (!(error instanceof HttpError)) return fingerprintFailure(error) === "cancelled" ? null : "computer";
  return error.code === "code_of_other_account" ? "otherAccount" : (byStatus[error.status] ?? "computer");
};

// What a failure at the fingerprint is called when it was to confirm a change.
const toConfirm: Partial<Record<ScanProblem, SignInProblem>> = {
  fingerprint: "confirm",
  computer: "confirmComputer",
};

export const scanNotice = (error: unknown, purpose: CodePurpose): void => {
  const problem = scanFailure(error);
  if (problem === "noFingerprint") offerFingerprint(purpose);
  else if (problem) signInNotice((purpose === "confirm" && toConfirm[problem]) || problem);
};
