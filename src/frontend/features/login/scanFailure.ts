// RF-US-02 on the phone: why the computer did not go in, by the server's answer: offline, a code that no longer
// serves or is no computer's code, a phone without session, a fingerprint refused, a phone with no fingerprint
// registered (which is offered to register right there), too many attempts; anything else. A fingerprint the
// user cancelled says nothing: they know.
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
  if (error instanceof HttpError) return byStatus[error.status] ?? "computer";
  return fingerprintFailure(error) === "cancelled" ? null : "computer";
};

export const scanNotice = (error: unknown): void => {
  const problem = scanFailure(error);
  if (problem === "noFingerprint") offerFingerprint();
  else if (problem) signInNotice(problem);
};
