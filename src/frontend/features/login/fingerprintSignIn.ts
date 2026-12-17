// RF-US-09: the phone's fingerprint of the day, and what it ended in: in; Google, when there is nothing to unlock
// (the 30 days passed, no fingerprint, a refused one: RF-US-09 «después se entra otra vez con Google»); or
// nothing, when the user cancelled or there is no connection (they try again).
import { HttpError } from "@lib/http/HttpError";
import { saveFingerprintSignIn } from "./api";
import { fingerprintMark } from "./fingerprintMark";

export const fingerprintSignIn = async (): Promise<"in" | "google" | null> => {
  try {
    await saveFingerprintSignIn();
    fingerprintMark.set();
    return "in";
  } catch (error) {
    const isRefused =
      error instanceof HttpError && (error.kind === "sessionExpired" || error.kind === "saveFailed");
    return isRefused ? "google" : null;
  }
};
