// CU-01 RF-US-01
import { useEffect, useState } from "preact/hooks";
import { useLocation } from "preact-iso";
import type { GoogleResult } from "@modules/signin/shared/types";
import { getGoogleSignIn } from "../api";
import { googleResult } from "@modules/signin/shared/googleResult";
import { signInNotice } from "../signInNotice";
import { useEnterApp } from "../useEnterApp";

export interface DesktopSignIn {
  isGoogleBusy: boolean;
  // How many times an account was denied: each one replays the red notice.
  denials: number;
  google: () => void;
}

// The computer's other way in, Google (CU-01 «Alternativa»; the phone reading the code is useComputerCode): back
// from Google, in, the red notice of an account nobody authorized, or why it failed.
export const useDesktopSignIn = (): DesktopSignIn => {
  const enter = useEnterApp();
  const { query } = useLocation();
  const [isGoogleBusy, setIsGoogleBusy] = useState(false);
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
  return { isGoogleBusy, denials, google: () => void google() };
};
