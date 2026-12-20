// CU-01 «la primera vez»: registers this phone's fingerprint; true once saved. Otherwise the sheet stays, to try
// again or do it later, and says why unless the user cancelled it. A phone whose session is not unlocked today
// (RF-US-09: its Google sign-in is from an earlier day; the server answers 401 session_expired), or whose Google
// sign-in is more than 10 minutes old (RF-US-33: 403 fresh_sign_in_needed), can only enter with Google again first.
import { HttpError } from "@lib/http/HttpError";
import { saveFingerprint } from "./api";
import { fingerprintFailure } from "./fingerprintFailure";
import { fingerprintMark } from "./fingerprintMark";
import { signInNotice, type SignInProblem } from "./signInNotice";

const isLocked = (error: unknown): boolean =>
  error instanceof HttpError &&
  ((error.status === 401 && error.code === "session_expired") || error.code === "fresh_sign_in_needed");

const problemOf = (error: unknown): SignInProblem | null => {
  if (isLocked(error)) return "googleAgain";
  const failure = fingerprintFailure(error);
  if (failure === "cancelled") return null;
  return failure === "offline" || failure === "limited" ? failure : "register";
};

export const registerFingerprint = async (): Promise<boolean> => {
  try {
    await saveFingerprint();
    fingerprintMark.set();
    return true;
  } catch (error) {
    const problem = problemOf(error);
    if (problem) signInNotice(problem);
    return false;
  }
};
