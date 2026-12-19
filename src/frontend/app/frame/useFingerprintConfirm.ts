// RF-US-29 on the phone (ADR-0047 §8): the fingerprint again; confirmed, the change waiting goes again. Cancelled at
// the prompt it stays, to try again; refused or failing, it says why; a phone without a fingerprint confirms with
// Google, like the computer.
import { useState } from "preact/hooks";
import { HttpError } from "@lib/http/HttpError";
import { showToast } from "@lib/ui/Toast/showToast";
import { getGoogleConfirm, saveFingerprintConfirm } from "@features/login/api";
import { fingerprintFailure, type FingerprintFailure } from "@features/login/fingerprintFailure";
import { signInNotice, type SignInProblem } from "@features/login/signInNotice";
import { answerConfirm } from "../confirmAgain";

export interface FingerprintConfirm {
  isBusy: boolean;
  confirm: () => void;
}

const notices: Record<FingerprintFailure, SignInProblem | null> = {
  cancelled: null,
  limited: "limited",
  offline: "offline",
  refused: "confirm",
  failed: "confirm",
};

const failed = (error: unknown): void => {
  if (error instanceof HttpError && error.code === "no_fingerprint") {
    void getGoogleConfirm(location.pathname);
    return;
  }
  const notice = notices[fingerprintFailure(error)];
  if (notice) signInNotice(notice);
};

export const useFingerprintConfirm = (): FingerprintConfirm => {
  const [isBusy, setIsBusy] = useState(false);
  const confirm = async (): Promise<void> => {
    setIsBusy(true);
    try {
      await saveFingerprintConfirm();
      answerConfirm(true);
      showToast({ text: "Listo: se guardó el cambio", isOk: true, icon: "shield-check" });
    } catch (error) {
      failed(error);
    }
    setIsBusy(false);
  };
  return { isBusy, confirm: () => void confirm() };
};
