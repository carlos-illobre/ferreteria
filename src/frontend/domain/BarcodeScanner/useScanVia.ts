// RF-VE-01 RF-US-06 RF-SC-35: which camera reads for this device, and changing it: the phone uses only its own; the
// computer asks: the linked phone's, and without one it shows how to connect it, or its own.
import { useEffect, useState } from "preact/hooks";
import { phoneConnect } from "../LinkedPhone/phoneConnect";
import { useLinkedPhone } from "../LinkedPhone/useLinkedPhone";
import { isCutHere } from "../Offline/isCutHere";
import { isOwnCamera } from "./isOwnCamera";
import type { ScanVia } from "./scanVia";

export interface ScanChoice {
  via: ScanVia;
  // Null: no phone is connected.
  phoneOwner: string | null;
  // Whether a phone can read for this device: the linked one, or one to connect.
  hasOther: boolean;
  isCut: boolean;
  // They chose the phone, connected now or not.
  isPhoneChosen: boolean;
  toOther: () => void;
  // The phone is connected already.
  toPhone: () => void;
  // What was asked, answered.
  byPhone: () => void;
  byComputer: () => void;
}

// The phone chosen, or the one that went away meanwhile: with none, how to connect it.
const phoneVia = (owner: string | null): ScanVia =>
  owner === null && phoneConnect.View ? "connect" : "phone";

const canUsePhone = (owner: string | null): boolean => owner !== null || phoneConnect.View !== null;

// With only one camera to use there is nothing to ask.
const viaOf = (chosen: ScanVia, owner: string | null): ScanVia => {
  if (chosen === "ask" && !canUsePhone(owner)) return "computer";
  return chosen === "phone" ? phoneVia(owner) : chosen;
};

// Reading already with the only one there was in a cut, its end does not stop it to ask.
const useChosen = (first: ScanVia, isCut: boolean) => {
  const [chosen, setVia] = useState<ScanVia>(first);
  const isOnlyOne = isCut && chosen === "ask";
  useEffect(() => {
    if (isOnlyOne) setVia("computer");
  }, [isOnlyOne]);
  return { chosen, setVia };
};

// What the phone reads comes through the server: in a cut only this device's camera is left.
export const useScanVia = (isPhone: boolean): ScanChoice => {
  const phoneOwner = useLinkedPhone();
  const isCut = isCutHere();
  const [own, first]: [ScanVia, ScanVia] = isPhone ? ["own", "own"] : ["computer", "ask"];
  const { chosen, setVia } = useChosen(first, isCut);
  const via = isCut ? own : viaOf(chosen, phoneOwner);
  return {
    via,
    phoneOwner,
    hasOther: !isPhone && !isCut && canUsePhone(phoneOwner),
    isCut,
    isPhoneChosen: chosen === "phone",
    // «connect» stays until its owner is done with the phone (phoneConnect), though it is linked before.
    toOther: () => setVia(isOwnCamera(via) ? phoneVia(phoneOwner) : "computer"),
    toPhone: () => setVia("phone"),
    byPhone: () => setVia(phoneVia(phoneOwner)),
    byComputer: () => setVia("computer"),
  };
};
