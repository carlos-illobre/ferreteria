// RF-US-02 on the phone: why the computer did not go in, by the server's answer: offline, a code that no longer
// serves or is no computer's code, a phone without session, a fingerprint refused, a phone with no fingerprint
// registered, too many attempts; anything else. A fingerprint the user cancelled says nothing: they know.
import { HttpError } from "@lib/http/HttpError";
import { fingerprintFailure } from "./fingerprintFailure";
import type { SignInProblem } from "./signInNotice";

const byStatus: Record<number, SignInProblem> = {
  0: "offline",
  400: "code",
  401: "phone",
  403: "fingerprint",
  409: "noFingerprint",
  410: "code",
  429: "limited",
};

export const scanFailure = (error: unknown): SignInProblem | null => {
  if (error instanceof HttpError) return byStatus[error.status] ?? "computer";
  return fingerprintFailure(error) === "cancelled" ? null : "computer";
};
