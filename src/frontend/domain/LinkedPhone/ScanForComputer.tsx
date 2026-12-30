// CU-06 «Escaneo desde el celular» RF-US-06 ADR-0030 §2
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { windowsApart } from "../WindowsApart/windowsApart";
import { listenPhoneScan, sendScan } from "./linkedPhoneApi";

const ScanDialog = windowsApart.of(
  () => import("../BarcodeScanner/ScanDialog"),
  (file) => file.ScanDialog,
);

const done = "Listo: el código llegó a la computadora";

const isSent = (code: string, key: string): Promise<boolean> =>
  sendScan(code, key).then(
    () => true,
    () => false,
  );

// RF-GE-02: if it does not go, the notice offers «Reintentar»; closing it only means scanning again. Every try has the same
// key (ADR-0028 §6): one whose answer was lost had arrived, and again it would add the product to the sale once more.
const send = async (code: string): Promise<void> => {
  const key = crypto.randomUUID();
  if (await isSent(code, key)) showToast({ text: done, isOk: true });
  else
    showFailure({
      text: "No se pudo mandar el código a la computadora",
      retriedText: done,
      onRetry: () => isSent(code, key),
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
