// RF-IN-11 RF-US-04 RF-GE-02 ADR-0030 §2: the phone's camera for the photo of a product open on the computer.
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { LazyPhoneCamera } from "./LazyPhoneCamera";
import { listenAskProductPhoto, sendProductPhoto, shrinkProductPhoto } from "./linkedPhoneApi";
import { nextPhotoAsk, type PhotoAsk } from "./nextPhotoAsk";
import { sendToComputer } from "./sendToComputer";

// Over any screen: the computer's ask opens the camera with the product's name; the photo goes to the computer, which
// is also told if it is closed without one; the computer's cancel closes it.
export const ProductPhotoForComputer = (): JSX.Element | null => {
  const [ask, setAsk] = useState<PhotoAsk | null>(null);
  useEffect(() => listenAskProductPhoto((heard) => setAsk((open) => nextPhotoAsk(open, heard))), []);
  if (!ask) return null;
  const { id, productName } = ask;
  const onPhoto = (photo: Blob): void => {
    setAsk(null);
    void sendToComputer(photo, {
      shrink: shrinkProductPhoto,
      send: (shrunk, key) => sendProductPhoto(id, shrunk, key),
    });
  };
  const onClose = (): void => {
    setAsk(null);
    // Not told, the computer still offers its own camera.
    void sendProductPhoto(id, null, crypto.randomUUID()).catch(() => undefined);
  };
  return (
    <LazyPhoneCamera
      key={id}
      title="Sacarle una foto"
      subtitle={productName}
      hint="Centrá el producto en el recuadro"
      onPhoto={onPhoto}
      onClose={onClose}
    />
  );
};
