// RF-US-02 on the phone (ADR-0031 §4 steps 2–3): the computer's code it read, then the fingerprint, which unlocks
// this phone for the day and approves the code: the computer goes in. The sheet closes either way, saying why the
// computer did not go in.
import { useEffect, useRef, useState } from "preact/hooks";
import { showToast } from "@lib/ui/Toast/showToast";
import { saveCodeApproval, saveCodeRead } from "../api";
import { scanFailure } from "../scanFailure";
import { signInNotice } from "../signInNotice";

export interface ComputerScan {
  isRead: boolean;
  read: (code: string) => void;
}

export const useComputerScan = (onClose: () => void): ComputerScan => {
  const [isRead, setIsRead] = useState(false);
  const isOpen = useRef(true);
  useEffect(
    () => () => {
      isOpen.current = false;
    },
    [],
  );
  const read = async (code: string): Promise<void> => {
    try {
      await saveCodeRead(code);
      if (!isOpen.current) return;
      setIsRead(true);
      await saveCodeApproval(code);
      showToast({ text: "Listo: la compu ya entró", isOk: true, icon: "monitor-smartphone" });
    } catch (error) {
      const problem = scanFailure(error);
      if (problem) signInNotice(problem);
    }
    onClose();
  };
  return { isRead, read: (code) => void read(code) };
};
