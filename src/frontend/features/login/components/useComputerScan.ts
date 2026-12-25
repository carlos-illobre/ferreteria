// RF-US-02, RF-US-29 on the phone (ADR-0031 §4 steps 2–3, ADR-0047 §8): the computer's code it read, then which computer
// asked for it and what for, for its owner to say it is theirs (a code someone else passed on lets that person in, or
// confirms what they do), then the fingerprint, which unlocks this phone for the day and approves the code: the
// computer goes in, or goes on with its change. The sheet closes either way, saying why it did not. Leaving a code to
// confirm without approving it tells the computer (RF-AU-10).
import { useEffect, useRef, useState } from "preact/hooks";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { CodeComputer, CodePurpose } from "@modules/signin/shared/types";
import { saveCodeApproval, saveCodeRead, saveCodeRefusal } from "../api";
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
  // Its owner says it is not, or closes the sheet.
  cancel: () => void;
}

const done: Record<CodePurpose, string> = {
  enter: "Listo: la compu ya entró",
  confirm: "Listo: confirmaste. El cambio sigue en la compu.",
};

// Nothing waits for it: a code the computer does not hear about runs out by itself.
const refuse = (code: string): void => {
  void saveCodeRefusal(code).catch(() => undefined);
  showToast({ text: "No se confirmó nada en la compu", icon: "undo-2" });
};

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
  const purpose = computer?.purpose ?? "enter";
  const failed = (error: unknown): void => {
    scanNotice(error, purpose);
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
      await saveCodeApproval(code.current, purpose);
      showToast({ text: done[purpose], isOk: true, icon: "monitor-smartphone" });
      onClose();
    } catch (error) {
      failed(error);
    }
  };
  const cancel = (): void => {
    onClose();
    if (step === "check" && purpose === "confirm") refuse(code.current);
  };
  return { step, computer, read: (scanned) => void read(scanned), confirm: () => void confirm(), cancel };
};
