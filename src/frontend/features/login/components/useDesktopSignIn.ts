// CU-01 RF-US-01 RF-US-02
import { useEffect, useState } from "preact/hooks";
import { useLocation } from "preact-iso";
import { showToast } from "@lib/ui/Toast/showToast";
import type { GoogleResult } from "@shared/login/types";
import { getGoogleSignIn, getPhoneScan } from "../api";
import { googleResult } from "../googleResult";
import { signInNotice } from "../signInNotice";
import { useEnterApp } from "../useEnterApp";

export interface DesktopSignIn {
  isGoogleBusy: boolean;
  isRead: boolean;
  // How many times an account was denied: each one replays the red notice.
  denials: number;
  google: () => void;
  readCode: () => void;
}

// The computer's two ways in: the phone reads the code (RF-US-02), or Google (CU-01 «Alternativa»); back from
// Google, in, the red notice of an account nobody authorized, or why it failed.
export const useDesktopSignIn = (): DesktopSignIn => {
  const enter = useEnterApp();
  const { query } = useLocation();
  const [isGoogleBusy, setIsGoogleBusy] = useState(false);
  const [isRead, setIsRead] = useState(false);
  const [denials, setDenials] = useState(0);
  const afterGoogle = (result: GoogleResult | null): void => {
    if (result === "in") return enter();
    if (result === "denied") return setDenials((count) => count + 1);
    if (result) signInNotice(result);
  };
  useEffect(() => afterGoogle(googleResult(query)), []);
  const google = async (): Promise<void> => {
    setIsGoogleBusy(true);
    const result = await getGoogleSignIn("computer");
    setIsGoogleBusy(false);
    afterGoogle(result);
  };
  const readCode = async (): Promise<void> => {
    if (isRead) return;
    setIsRead(true);
    if ((await getPhoneScan()) === "denied") {
      setIsRead(false);
      afterGoogle("denied");
      return;
    }
    showToast({ text: "Listo: entraste con la huella del celular", isOk: true, icon: "fingerprint" });
    enter(700);
  };
  return { isGoogleBusy, isRead, denials, google: () => void google(), readCode: () => void readCode() };
};
