// CU-01 «la primera vez»: registers this phone's fingerprint; true once saved. Otherwise the sheet stays, to try
// again or do it later, and says why unless the user cancelled it.
import { saveFingerprint } from "./api";
import { fingerprintFailure } from "./fingerprintFailure";
import { fingerprintMark } from "./fingerprintMark";
import { signInNotice } from "./signInNotice";

export const registerFingerprint = async (): Promise<boolean> => {
  try {
    await saveFingerprint();
    fingerprintMark.set();
    return true;
  } catch (error) {
    const failure = fingerprintFailure(error);
    if (failure !== "cancelled")
      signInNotice(failure === "offline" || failure === "limited" ? failure : "register");
    return false;
  }
};
