// CU-06 «Escaneo desde el celular» RF-US-06 ADR-0030 §2
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { ScanDialog } from "../BarcodeScanner/ScanDialog";
import { listenPhoneScan, sendScan } from "./linkedPhoneApi";

const done = "Listo: el código llegó a la computadora";

const isSent = (code: string): Promise<boolean> =>
  sendScan(code).then(
    () => true,
    () => false,
  );

// RF-GE-02: if it does not go, the notice offers «Reintentar»; closing it only means scanning again.
const send = async (code: string): Promise<void> => {
  if (await isSent(code)) showToast({ text: done, isOk: true });
  else
    showFailure({
      text: "No se pudo mandar el código a la computadora",
      retriedText: done,
      onRetry: () => isSent(code),
      isClosable: true,
    });
};

// On the phone, over any screen: the computer's ask opens the camera; the code read goes to the computer, and
// the computer's cancel closes it.
export const ScanForComputer = (): JSX.Element | null => {
  const [isOpen, setOpen] = useState(false);
  useEffect(() => listenPhoneScan(setOpen), []);
  if (!isOpen) return null;
  const onRead = (code: string): void => {
    setOpen(false);
    void send(code);
  };
  return <ScanDialog sample={null} onRead={onRead} onClose={() => setOpen(false)} />;
};
