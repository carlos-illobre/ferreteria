// RF-US-02, RF-US-29 on the phone: why the computer did not go in (or its change was not confirmed), by the server's
// answer: offline, a code that no longer serves or is no computer's code, one of a computer with another account, a
// fingerprint refused, too many attempts; anything else. What the phone can do on the way (Google, registering the
// fingerprint, putting it again) is no failure: useComputerScan goes on.
import type { CodePurpose } from "@modules/signin/shared/types";
import { HttpError } from "@lib/http/HttpError";
import { signInNotice, type SignInProblem } from "./signInNotice";

const byStatus: Record<number, SignInProblem> = {
  0: "offline",
  400: "code",
  403: "fingerprint",
  410: "code",
  429: "limited",
};

const scanFailure = (error: unknown): SignInProblem => {
  if (!(error instanceof HttpError)) return "computer";
  return error.code === "code_of_other_account" ? "otherAccount" : (byStatus[error.status] ?? "computer");
};

// What a failure at the fingerprint is called when it was to confirm a change.
const toConfirm: Partial<Record<SignInProblem, SignInProblem>> = {
  fingerprint: "confirm",
  computer: "confirmComputer",
};

export const scanNotice = (error: unknown, purpose: CodePurpose): void => {
  const problem = scanFailure(error);
  signInNotice((purpose === "confirm" && toConfirm[problem]) || problem);
};
