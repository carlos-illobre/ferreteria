// RF-IN-11 RF-US-04 RF-GE-02 ADR-0030 §2: on the phone, what one ask of the computer for a product's photo opens: the camera and,
// once shot, nothing on screen: the photo is kept to send it again if the computer asks again.
import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { createKeptShot, type KeptShot } from "./createKeptShot";
import type { PhotoAsk } from "./nextPhotoAsk";
import { PhoneCamera } from "./PhoneCamera";
import { productPhotoWay } from "./productPhotoWay";
import { sendToComputer } from "./sendToComputer";

export interface ProductPhotoCameraProps {
  // Another object each time the computer asks.
  ask: PhotoAsk;
  // Closed without a photo.
  onClose: () => void;
}

export const ProductPhotoCamera = ({ ask, onClose }: ProductPhotoCameraProps): JSX.Element | null => {
  const [isShot, setShot] = useState(false);
  const kept = useRef<KeptShot | null>(null);
  useEffect(() => kept.current?.sendAgain(), [ask]);
  useEffect(() => () => kept.current?.end(), []);
  if (isShot) return null;
  const onPhoto = (photo: Blob): void => {
    // A second tap on the shutter before the first photo was ready.
    if (kept.current) return;
    kept.current = createKeptShot(() => sendToComputer(photo, productPhotoWay(ask.id)));
    setShot(true);
  };
  return (
    <PhoneCamera
      title="Sacarle una foto"
      subtitle={ask.productName}
      hint="Centrá el producto en el recuadro"
      onPhoto={onPhoto}
      onClose={onClose}
    />
  );
};
