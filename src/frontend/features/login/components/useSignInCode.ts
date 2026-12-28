// RF-US-02 (ADR-0031 §4): the computer's code to come in: approved on the phone, the computer trades it for its session.
import { saveComputerCode, saveComputerSignIn } from "../api";
import { leftSession } from "../leftSession";
import { useComputerCode, type ComputerCode } from "./useComputerCode";

export const useSignInCode = (onIn: () => void): ComputerCode =>
  useComputerCode({
    ask: saveComputerCode,
    approved: async (secret) => {
      await saveComputerSignIn(secret);
      leftSession.comeBack();
      onIn();
    },
  });
