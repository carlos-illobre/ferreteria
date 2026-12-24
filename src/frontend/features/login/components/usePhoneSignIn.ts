// CU-01 RF-US-01 RF-US-09 RF-US-14
import { useEffect, useState } from "preact/hooks";
import { useLocation } from "preact-iso";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { GoogleResult } from "@modules/signin/shared/types";
import { getGoogleSignIn } from "../api";
import { fingerprintMark } from "../fingerprintMark";
import { googleTrip } from "../googleTrip";
import { fingerprintSignIn } from "../fingerprintSignIn";
import { googleResult } from "@modules/signin/shared/googleResult";
import { publicDemo } from "../publicDemo";
import { signInNotice } from "../signInNotice";
import { useEnterApp } from "../useEnterApp";
import { useLinkedCode } from "./useLinkedCode";

export type PhoneWay = "google" | "finger";

export interface PhoneSignIn {
  busy: PhoneWay | null;
  sheet: "fingerprint" | "scan" | null;
  // The computer's code to go on with in «scan», brought by its link (RF-US-02); null: the camera reads it.
  code: string | null;
  signIn: (way: PhoneWay) => void;
  scan: () => void;
  closeSheet: () => void;
  enter: (delay: number) => void;
}

const deny = (): void => {
  showToast({
    text: "Esa cuenta no está autorizada. Pedile a alguien del negocio que la agregue.",
    icon: "shield-x",
  });
};

// CU-01 «la primera vez»: a phone without its fingerprint is offered to register it; never in the public demo.
const offersFingerprint = (): boolean => !fingerprintMark.isHere() && !publicDemo.isOn();

// The phone's ways in (CU-01): Google or the fingerprint of the day (RF-US-09); back from Google, the first time
// on this phone it offers to register the fingerprint; an account nobody authorized, a failed return or too many
// attempts are told so. «Escanear código
// QR» lets the computer in. In the public demo, Google goes straight in: one tap (RF-US-14).
export const usePhoneSignIn = (): PhoneSignIn => {
  const enterApp = useEnterApp();
  const { query } = useLocation();
  const [busy, setBusy] = useState<PhoneWay | null>(null);
  const [{ sheet, code }, setOpen] = useState<Pick<PhoneSignIn, "sheet" | "code">>({
    sheet: null,
    code: null,
  });
  const openCode = (read: string | null): void => setOpen({ sheet: "scan", code: read });
  // RF-US-33: back from the Google a fingerprint needed, to what it was doing; otherwise, to the first screen.
  const enter = (delay?: number): void => {
    const back = googleTrip.back();
    if (back && "code" in back) openCode(back.code);
    else enterApp(delay, back?.path);
  };
  const afterGoogle = (result: GoogleResult | null): void => {
    if (result === "in") return offersFingerprint() ? setOpen({ sheet: "fingerprint", code: null }) : enter();
    if (result === "denied") return deny();
    if (result) signInNotice(result);
  };
  useEffect(() => afterGoogle(googleResult(query)), []);
  useLinkedCode(openCode);
  const google = async (): Promise<void> => {
    setBusy("google");
    afterGoogle(await getGoogleSignIn("phone").finally(() => setBusy(null)));
  };
  const finger = async (): Promise<void> => {
    setBusy("finger");
    const outcome = await fingerprintSignIn();
    setBusy(null);
    if (outcome === "in") enter();
    if (outcome === "google") await google();
  };
  const signIn = (way: PhoneWay): void => void (way === "google" ? google() : finger());
  return {
    ...{ busy, sheet, code, signIn, enter },
    scan: () => openCode(null),
    closeSheet: () => setOpen({ sheet: null, code: null }),
  };
};
