// RF-IN-11 RF-US-04 (ADR-0030 §2): while the computer wants the linked phone's photo of a product, the phone's camera is open
// for it and the photo arrives here, though the phone went away meanwhile (it locked after the shot); once it stops
// wanting it, the phone's camera closes. Each ask has an id of its own, so the photo of another one, or of another product,
// is never taken for this one. The presence comes when a channel opens (§3), the phone's or this one's, which may have
// missed something while closed: the same ask goes again, and the phone opens its camera or sends the photo it took.
import { useEffect, useRef, useState } from "preact/hooks";
import { askProductPhoto, listenPresence, listenProductPhoto } from "./linkedPhoneApi";

// closed: the phone's camera was closed without a photo; failed: it could not be asked to open.
export type PhoneWaitStep = "waiting" | "closed" | "failed";

export interface PhonePhotoOf {
  productId: string;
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
  productId: string,
  onStep: (step: PhoneWaitStep) => void,
  onPhoto: (photo: Blob) => void,
): PhoneAsk => {
  const id = crypto.randomUUID();
  let isOpen = true;
  let asked: Promise<void> = Promise.resolve();
  const repeat = (): void => {
    onStep("waiting");
    asked = askProductPhoto(id, productId).catch(() => void (isOpen && onStep("failed")));
  };
  const stopPhoto = listenProductPhoto((sent) => {
    if (sent.id !== id) return;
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
      // After the ask, never before it: the phone's camera would stay open.
      void asked.then(() => askProductPhoto(id, null)).catch(() => undefined);
    },
  };
};

export const usePhonePhoto = ({ productId, isWanted, onPhoto }: PhonePhotoOf): PhonePhoto => {
  const [step, setStep] = useState<PhoneWaitStep>("waiting");
  const [asks, setAsks] = useState(0);
  const latest = useRef(onPhoto);
  latest.current = onPhoto;
  const ask = useRef<PhoneAsk | null>(null);
  useEffect(() => {
    if (!isWanted) return undefined;
    const opened = openAsk(productId, setStep, (photo) => latest.current(photo));
    ask.current = opened;
    return opened.end;
  }, [isWanted, productId, asks]);
  // Closed on the phone, that ask is over: another one.
  const askAgain = (): void => (step === "closed" ? setAsks(asks + 1) : ask.current?.repeat());
  return { step, askAgain };
};
