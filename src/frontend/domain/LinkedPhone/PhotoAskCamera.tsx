// RF-GE-19 RF-US-04 RF-GE-02 ADR-0030 §2: on the phone, what one ask of the computer for a photo opens: the camera and, once
// shot, nothing on screen: the photo is kept to send it again if the computer asks again.
import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { shrinkImage } from "@lib/image/shrinkImage";
import { photoKinds } from "../PhotoWindow/photoKinds";
import { createKeptShot, type KeptShot } from "./createKeptShot";
import { sendPhonePhoto } from "./linkedPhoneApi";
import type { PhotoAsk } from "./nextPhotoAsk";
import { PhoneCamera } from "./PhoneCamera";
import { sendToComputer } from "./sendToComputer";
import { watchAskOver } from "./watchAskOver";

export interface PhotoAskCameraProps {
  // Another object each time the computer asks.
  ask: PhotoAsk;
  // The computer no longer wants it.
  onOver: () => void;
  // Closed without a photo.
  onClose: () => void;
}

const sendShot = ({ id, purpose }: PhotoAsk, photo: Blob): Promise<void> =>
  sendToComputer(photo, {
    shrink: (taken) => shrinkImage(taken, photoKinds[purpose].size),
    send: (shrunk, key) => sendPhonePhoto({ id, purpose }, shrunk, key),
  });

export const PhotoAskCamera = ({ ask, onOver, onClose }: PhotoAskCameraProps): JSX.Element | null => {
  const [isShot, setShot] = useState(false);
  const kept = useRef<KeptShot | null>(null);
  useEffect(() => kept.current?.sendAgain(), [ask]);
  useEffect(() => () => kept.current?.end(), []);
  // Once shot, the photo stays kept: the computer that is not heard now may come back for it.
  useEffect(() => (isShot ? undefined : watchAskOver(onOver)), [ask, isShot]);
  if (isShot) return null;
  const { title, hint, name } = photoKinds[ask.purpose];
  const onPhoto = (photo: Blob): void => {
    // A second tap on the shutter before the first photo was ready.
    if (kept.current) return;
    kept.current = createKeptShot(() => sendShot(ask, photo));
    setShot(true);
  };
  return <PhoneCamera {...{ title, hint, name, onPhoto, onClose }} subtitle={ask.productName ?? ""} />;
};
