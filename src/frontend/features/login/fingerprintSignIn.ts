// RF-US-09: the phone's fingerprint of the day, and what it ended in: in; Google, when there is nothing to unlock
// (the 30 days passed, no fingerprint, a refused one: RF-US-09 «después se entra otra vez con Google»); or it stays,
// saying why unless the user cancelled it.
import { saveFingerprintSignIn } from "./api";
import { fingerprintFailure } from "./fingerprintFailure";
import { fingerprintMark } from "./fingerprintMark";
import { leftSession } from "./leftSession";
import { signInNotice } from "./signInNotice";

export const fingerprintSignIn = async (): Promise<"in" | "google" | null> => {
  try {
    fingerprintMark.set(await saveFingerprintSignIn());
    leftSession.comeBack();
    return "in";
  } catch (error) {
    const failure = fingerprintFailure(error);
    if (failure === "refused") return "google";
    if (failure !== "cancelled") signInNotice(failure === "failed" ? "fingerprint" : failure);
    return null;
  }
};
