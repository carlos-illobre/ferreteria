// RF-US-29 on the phone (ADR-0047 §8): the fingerprint again; confirmed, the change waiting goes again, and what made
// it says once it is saved (or why not): the fingerprint only confirms who acts. Cancelled at the prompt it stays, to
// try again; refused or failing, it says why. A phone without a fingerprint registers it right there (RF-US-33) and
// goes on; if Google was too long ago, only signing in again helps.
import { useState } from "preact/hooks";
import { HttpError } from "@lib/http/HttpError";
import { saveFingerprintConfirm } from "@features/login/api";
import { fingerprintFailure, type FingerprintFailure } from "@features/login/fingerprintFailure";
import { registerFingerprint, type Registration } from "@features/login/registerFingerprint";
import { signInNotice, type SignInProblem } from "@features/login/signInNotice";
import { answerConfirm, confirmStep } from "../confirmAgain";

export type FingerprintStep = "confirm" | "register" | "google";

export interface FingerprintConfirm {
  step: FingerprintStep;
  isBusy: boolean;
  // What the step asks for: the fingerprint to confirm, or to register it.
  go: () => void;
}

const notices: Record<FingerprintFailure, SignInProblem | null> = {
  cancelled: null,
  limited: "limited",
  offline: "offline",
  refused: "confirm",
  failed: "confirm",
};

// The step after trying to confirm; null once confirmed.
const confirm = async (): Promise<FingerprintStep | null> => {
  try {
    await saveFingerprintConfirm(confirmStep.value);
    return null;
  } catch (error) {
    if (error instanceof HttpError && error.code === "no_fingerprint") return "register";
    const notice = notices[fingerprintFailure(error)];
    if (notice) signInNotice(notice);
    return "confirm";
  }
};

const afterRegister: Record<Registration, FingerprintStep> = {
  saved: "confirm",
  google: "google",
  notSaved: "register",
};

export const useFingerprintConfirm = (): FingerprintConfirm => {
  const [step, setStep] = useState<FingerprintStep>("confirm");
  const [isBusy, setIsBusy] = useState(false);
  const go = async (): Promise<void> => {
    setIsBusy(true);
    const next = step === "register" ? afterRegister[await registerFingerprint()] : await confirm();
    setIsBusy(false);
    if (next) setStep(next);
    else answerConfirm(true);
  };
  return { step, isBusy, go: () => void go() };
};
