// CU-13 step 1 RF-CO-02 RF-GE-02 RF-GE-06 ADR-0030 §2 ADR-0035: the phone's camera for the computer's Recepción.
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { LazyPhoneCamera } from "@domain/LinkedPhone/LazyPhoneCamera";
import { sendToComputer } from "@domain/LinkedPhone/sendToComputer";
import { listenAskPhoto, sendPhonePhoto, shrinkPhonePhoto } from "../api";

// On the phone, over any screen: the computer's ask opens the camera; the photo goes to the computer, and the
// computer's cancel (it left Recepción) closes it.
export const PhotoForComputer = (): JSX.Element | null => {
  const [isOpen, setOpen] = useState(false);
  useEffect(() => listenAskPhoto(setOpen), []);
  if (!isOpen) return null;
  const onPhoto = (photo: Blob): void => {
    setOpen(false);
    void sendToComputer(photo, { shrink: shrinkPhonePhoto, send: sendPhonePhoto });
  };
  return (
    <LazyPhoneCamera
      title="Sacarle una foto al remito"
      hint="Encuadrá el remito entero, de frente"
      name="Remito"
      onPhoto={onPhoto}
      onClose={() => setOpen(false)}
    />
  );
};
