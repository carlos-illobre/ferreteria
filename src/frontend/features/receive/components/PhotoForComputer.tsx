// CU-13 step 1 RF-CO-02 RF-GE-02 RF-GE-06 ADR-0030 §2 ADR-0035: the phone's camera for the computer's Recepción.
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { windowsApart } from "@domain/WindowsApart/windowsApart";
import { listenAskPhoto } from "../api";
import { photoSend } from "../photoSend";

const done = "Listo: la foto llegó a la computadora";

const isSent = (once: () => Promise<void>): Promise<boolean> =>
  once().then(
    () => true,
    () => false,
  );

// RF-GE-02: if it does not go, the notice offers «Reintentar»; closing it only means taking it again.
const send = async (photo: Blob): Promise<void> => {
  const once = photoSend(photo);
  if (await isSent(once)) showToast({ text: done, isOk: true });
  else
    showFailure({
      text: "No se pudo mandar la foto a la computadora",
      retriedText: done,
      onRetry: () => isSent(once),
      isClosable: true,
    });
};

const Camera = windowsApart.of(
  () => import("./DeliveryCamera"),
  (file) => file.DeliveryCamera,
);

// On the phone, over any screen: the computer's ask opens the camera; the photo goes to the computer, and the
// computer's cancel (it left Recepción) closes it.
export const PhotoForComputer = (): JSX.Element | null => {
  const [isOpen, setOpen] = useState(false);
  useEffect(() => listenAskPhoto(setOpen), []);
  if (!isOpen) return null;
  const onPhoto = (photo: Blob): void => {
    setOpen(false);
    void send(photo);
  };
  return <Camera onPhoto={onPhoto} onClose={() => setOpen(false)} />;
};
