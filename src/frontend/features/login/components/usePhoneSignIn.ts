import { useState } from "preact/hooks";
import { showToast } from "@lib/ui/index";
import { getGoogleSignIn } from "../api";
import { useEnterApp } from "../useEnterApp";

export type PhoneWay = "google" | "finger";

export interface PhoneSignIn {
  busy: PhoneWay | null;
  sheet: "fingerprint" | "scan" | null;
  signIn: (way: PhoneWay) => void;
  scan: () => void;
  closeSheet: () => void;
  enter: (delay: number) => void;
}

// The phone's ways in (CU-01): Google or the fingerprint; the first time, it offers to register the
// fingerprint; an account nobody authorized is told so. «Escanear código QR» lets the computer in.
export const usePhoneSignIn = (): PhoneSignIn => {
  const enter = useEnterApp();
  const [busy, setBusy] = useState<PhoneWay | null>(null);
  const [sheet, setSheet] = useState<PhoneSignIn["sheet"]>(null);
  const signIn = async (way: PhoneWay): Promise<void> => {
    setBusy(way);
    const result = await getGoogleSignIn();
    setBusy(null);
    if (result === "firstTime") return setSheet("fingerprint");
    if (result === "in") return enter();
    showToast({
      text: "Esa cuenta no está autorizada. Pedile a alguien del negocio que la agregue.",
      icon: "shield-x",
    });
  };
  return {
    busy,
    sheet,
    signIn: (way) => void signIn(way),
    scan: () => setSheet("scan"),
    closeSheet: () => setSheet(null),
    enter,
  };
};
