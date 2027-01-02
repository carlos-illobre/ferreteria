// RF-US-29 on the computer (ADR-0047 §8): the code the person's phone reads to confirm who acts. Approved, the server has
// confirmed this session: it says so for a moment and the change waiting goes. Refused, read by a phone with another
// account or not approved in time, it ends and says why; another code is asked by hand.
import { useState } from "preact/hooks";
import { saveConfirmCode } from "@features/login/api";
import { useComputerCode, type ComputerCode } from "@features/login/components/useComputerCode";
import { answerConfirm, confirmStep } from "../confirmAgain";

// As long as «Listo» shows before the change goes on, like coming in (SignInCard).
const DONE_MS = 900;

export interface ConfirmCodeShown extends ComputerCode {
  hasFingerprint: boolean;
  isApproved: boolean;
}

export const useConfirmCode = (): ConfirmCodeShown => {
  const [hasFingerprint, setHasFingerprint] = useState(true);
  const [isApproved, setIsApproved] = useState(false);
  const code = useComputerCode({
    ask: async () => {
      const qr = await saveConfirmCode(confirmStep.value);
      setHasFingerprint(qr.hasFingerprint);
      return qr;
    },
    approved: async () => {
      setIsApproved(true);
      setTimeout(() => answerConfirm(true), DONE_MS);
    },
    endsOnce: true,
  });
  return { ...code, hasFingerprint, isApproved };
};
