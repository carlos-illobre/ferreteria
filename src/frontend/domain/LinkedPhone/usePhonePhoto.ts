// RF-IN-11 RF-US-04 (ADR-0030 §2): while the computer waits for the linked phone's photo of a product, the phone's camera
// is open for it and the photo arrives here; once it stops waiting, the phone's camera closes. Each ask has an id of
// its own, so the photo of another one, or of another product, is never taken for this one.
import { useEffect, useRef, useState } from "preact/hooks";
import { askProductPhoto, listenProductPhoto } from "./linkedPhoneApi";

// closed: the phone's camera was closed without a photo; failed: it could not be asked to open.
export type PhoneWaitStep = "waiting" | "closed" | "failed";

export interface PhonePhotoOf {
  productId: string;
  isWaiting: boolean;
  onPhoto: (photo: Blob) => void;
}

export interface PhonePhoto {
  step: PhoneWaitStep;
  askAgain: () => void;
}

export const usePhonePhoto = ({ productId, isWaiting, onPhoto }: PhonePhotoOf): PhonePhoto => {
  const [step, setStep] = useState<PhoneWaitStep>("waiting");
  const [asks, setAsks] = useState(0);
  const latest = useRef(onPhoto);
  latest.current = onPhoto;
  useEffect(() => {
    if (!isWaiting) return undefined;
    const id = crypto.randomUUID();
    let isOver = false;
    setStep("waiting");
    const stop = listenProductPhoto((sent) => {
      if (sent.id !== id) return;
      if (sent.photo) latest.current(sent.photo);
      else setStep("closed");
    });
    const asked = askProductPhoto(id, productId).catch(() => void (isOver || setStep("failed")));
    return () => {
      isOver = true;
      stop();
      // After the ask, never before it: the phone's camera would stay open.
      void asked.then(() => askProductPhoto(id, null)).catch(() => undefined);
    };
  }, [isWaiting, productId, asks]);
  return { step, askAgain: () => setAsks(asks + 1) };
};
