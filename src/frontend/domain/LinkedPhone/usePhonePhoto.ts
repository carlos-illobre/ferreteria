// RF-GE-19 RF-US-04 (ADR-0030 §2): while the computer wants a photo from the linked phone, the phone's camera is open
// for it and the photo arrives here, though the phone went away meanwhile (it locked after the shot); once it stops
// wanting it, the phone's camera closes. Each ask has an id of its own, so the photo of another one, product or screen
// is never taken for this one. The presence comes when a channel opens (§3), the phone's or this one's, which may have
// missed something while closed: the same ask goes again, and the phone opens its camera or sends the photo it took.
import { useEffect, useRef, useState } from "preact/hooks";
import type { PhotoPurpose } from "@shared/phonePhoto/types";
import { askPhonePhoto, listenPhonePhoto, listenPresence } from "./linkedPhoneApi";

// closed: the phone's camera was closed without a photo; failed: it could not be asked to open.
export type PhoneWaitStep = "waiting" | "closed" | "failed";

export interface PhotoTarget {
  purpose: PhotoPurpose;
  // Whose photo, only of a product.
  productId: string | null;
}

export interface PhonePhotoOf extends PhotoTarget {
  isWanted: boolean;
  onPhoto: (photo: Blob) => void;
}

export interface PhonePhoto {
  step: PhoneWaitStep;
  askAgain: () => void;
}

interface PhoneAsk {
  // The same ask, again.
  repeat: () => void;
  end: () => void;
}

const openAsk = (
  target: PhotoTarget,
  onStep: (step: PhoneWaitStep) => void,
  onPhoto: (photo: Blob) => void,
): PhoneAsk => {
  const id = crypto.randomUUID();
  let isOpen = true;
  // Every time it was asked: a slow one must not arrive after the end.
  let asked: Promise<unknown> = Promise.resolve();
  const repeat = (): void => {
    onStep("waiting");
    const sent = askPhonePhoto({ ...target, id, isOpen: true }).catch(
      () => void (isOpen && onStep("failed")),
    );
    asked = Promise.all([asked, sent]);
  };
  const stopPhoto = listenPhonePhoto((sent) => {
    if (sent.id !== id || sent.purpose !== target.purpose) return;
    if (sent.photo) return onPhoto(sent.photo);
    isOpen = false;
    onStep("closed");
  });
  let isStarting = true;
  const stopPresence = listenPresence(({ isPhoneConnected }) => {
    if (isPhoneConnected && isOpen && !isStarting) repeat();
  });
  isStarting = false;
  repeat();
  return {
    repeat,
    end: () => {
      isOpen = false;
      stopPhoto();
      stopPresence();
      // After the asks, never before: the phone's camera would stay open.
      void asked.then(() => askPhonePhoto({ ...target, id, isOpen: false })).catch(() => undefined);
    },
  };
};

export const usePhonePhoto = ({ purpose, productId, isWanted, onPhoto }: PhonePhotoOf): PhonePhoto => {
  const [step, setStep] = useState<PhoneWaitStep>("waiting");
  const [asks, setAsks] = useState(0);
  const latest = useRef(onPhoto);
  latest.current = onPhoto;
  const ask = useRef<PhoneAsk | null>(null);
  useEffect(() => {
    if (!isWanted) return undefined;
    const opened = openAsk({ purpose, productId }, setStep, (photo) => latest.current(photo));
    ask.current = opened;
    return opened.end;
  }, [isWanted, purpose, productId, asks]);
  // Closed on the phone, that ask is over: another one.
  const askAgain = (): void => (step === "closed" ? setAsks(asks + 1) : ask.current?.repeat());
  return { step, askAgain };
};
