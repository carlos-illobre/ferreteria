import { useState } from "preact/hooks";
import { showToast } from "@lib/ui/index";
import { getGoogleSignIn, getPhoneScan } from "../api";
import { useEnterApp } from "../useEnterApp";

export interface DesktopSignIn {
  isGoogleBusy: boolean;
  isRead: boolean;
  // How many times an account was denied: each one replays the red notice.
  denials: number;
  google: () => void;
  readCode: () => void;
}

// The computer's two ways in: the phone reads the code (RF-US-02), or Google (CU-01 «Alternativa»).
export const useDesktopSignIn = (): DesktopSignIn => {
  const enter = useEnterApp();
  const [isGoogleBusy, setIsGoogleBusy] = useState(false);
  const [isRead, setIsRead] = useState(false);
  const [denials, setDenials] = useState(0);
  const deny = (): void => setDenials((count) => count + 1);
  const google = async (): Promise<void> => {
    setIsGoogleBusy(true);
    const result = await getGoogleSignIn();
    setIsGoogleBusy(false);
    if (result === "denied") deny();
    else enter();
  };
  const readCode = async (): Promise<void> => {
    if (isRead) return;
    setIsRead(true);
    if ((await getPhoneScan()) === "denied") {
      setIsRead(false);
      deny();
      return;
    }
    showToast({ text: "Listo: entraste con la huella del celular", isOk: true, icon: "fingerprint" });
    enter(700);
  };
  return { isGoogleBusy, isRead, denials, google: () => void google(), readCode: () => void readCode() };
};
