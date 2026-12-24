// CU-01 «la primera vez»: registers this phone's fingerprint; "saved" once it is. Otherwise what asked for it stays, to
// try again or do it later, and it says why unless the user cancelled it. A phone whose session is not unlocked today
// (RF-US-09: its Google sign-in is from an earlier day; the server answers 401 session_expired), or whose Google
// sign-in is more than 10 minutes old (RF-US-33: 403 fresh_sign_in_needed), can only enter with Google again first:
// "google", for whoever asked to say so and offer it.
import { HttpError } from "@lib/http/HttpError";
import { saveFingerprint } from "./api";
import { fingerprintFailure } from "./fingerprintFailure";
import { fingerprintMark } from "./fingerprintMark";
import { signInNotice, type SignInProblem } from "./signInNotice";

const isLocked = (error: unknown): boolean =>
  error instanceof HttpError &&
  ((error.status === 401 && error.code === "session_expired") || error.code === "fresh_sign_in_needed");

const problemOf = (error: unknown): SignInProblem | null => {
  const failure = fingerprintFailure(error);
  if (failure === "cancelled") return null;
  return failure === "offline" || failure === "limited" ? failure : "register";
};

export type Registration = "saved" | "google" | "notSaved";

export const registerFingerprint = async (): Promise<Registration> => {
  try {
    await saveFingerprint();
    fingerprintMark.set();
    return "saved";
  } catch (error) {
    if (isLocked(error)) return "google";
    const problem = problemOf(error);
    if (problem) signInNotice(problem);
    return "notSaved";
  }
};
