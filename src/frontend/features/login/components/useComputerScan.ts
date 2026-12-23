// RF-US-02 on the phone (ADR-0031 §4 steps 2–3): the computer's code it read, then which computer asked for it, for
// its owner to say it is theirs («Sí, soy yo»: a code someone else passed on lets that person in), then the
// fingerprint, which unlocks this phone for the day and approves the code: the computer goes in. The sheet closes
// either way, saying why the computer did not go in.
import { useEffect, useRef, useState } from "preact/hooks";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { CodeComputer } from "@modules/signin/shared/types";
import { saveCodeApproval, saveCodeRead } from "../api";
import { scanNotice } from "../scanFailure";

// Aiming at the code, checking the computer that asked for it, putting the fingerprint.
export type ScanStep = "aim" | "check" | "fingerprint";

export interface ComputerScan {
  step: ScanStep;
  // The computer that asked for the code read; null while aiming.
  computer: CodeComputer | null;
  read: (code: string) => void;
  // Its owner says it is theirs: the fingerprint comes next.
  confirm: () => void;
}

export const useComputerScan = (onClose: () => void): ComputerScan => {
  const [computer, setComputer] = useState<CodeComputer | null>(null);
  const [step, setStep] = useState<ScanStep>("aim");
  const code = useRef("");
  const isOpen = useRef(true);
  useEffect(
    () => () => {
      isOpen.current = false;
    },
    [],
  );
  const failed = (error: unknown): void => {
    scanNotice(error);
    onClose();
  };
  const read = async (scanned: string): Promise<void> => {
    code.current = scanned;
    const asking = await saveCodeRead(scanned).catch(failed);
    if (!asking || !isOpen.current) return;
    setComputer(asking);
    setStep("check");
  };
  const confirm = async (): Promise<void> => {
    setStep("fingerprint");
    try {
      await saveCodeApproval(code.current);
      showToast({ text: "Listo: la compu ya entró", isOk: true, icon: "monitor-smartphone" });
      onClose();
    } catch (error) {
      failed(error);
    }
  };
  return { step, computer, read: (scanned) => void read(scanned), confirm: () => void confirm() };
};
