// RF-US-06 (ADR-0030 §2): while the computer waits for the linked phone, the phone's camera is open for it and the
// code it reads arrives here; once it stops waiting, the phone's camera closes.
import { useEffect, useRef } from "preact/hooks";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { askPhoneScan, listenScan } from "./linkedPhoneApi";

const ask = (isOpen: boolean): void =>
  void askPhoneScan(isOpen).catch(() => {
    if (isOpen) showToast({ text: "No se pudo abrir la cámara del celular", icon: "smartphone" });
  });

export const usePhoneRead = (isWaiting: boolean, onCode: (code: string) => void): void => {
  const latest = useRef(onCode);
  latest.current = onCode;
  useEffect(() => {
    if (!isWaiting) return undefined;
    const stop = listenScan((code) => latest.current(code));
    ask(true);
    return () => {
      stop();
      ask(false);
    };
  }, [isWaiting]);
};
