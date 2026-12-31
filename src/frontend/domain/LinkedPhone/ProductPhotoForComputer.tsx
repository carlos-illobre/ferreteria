// RF-IN-11 RF-US-04 ADR-0006 ADR-0030 §2: the phone hears the computer's asks for a product's photo, over any screen.
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { windowsApart } from "../WindowsApart/windowsApart";
import { listenAskProductPhoto, sendProductPhoto } from "./linkedPhoneApi";
import { nextPhotoAsk, type PhotoAsk } from "./nextPhotoAsk";

const Camera = windowsApart.of(
  () => import("./ProductPhotoCamera"),
  (file) => file.ProductPhotoCamera,
);

// The computer's cancel closes the camera; closed here without a photo, the computer is told.
export const ProductPhotoForComputer = (): JSX.Element | null => {
  const [ask, setAsk] = useState<PhotoAsk | null>(null);
  useEffect(() => listenAskProductPhoto((heard) => setAsk((open) => nextPhotoAsk(open, heard))), []);
  if (!ask) return null;
  const onClose = (): void => {
    setAsk(null);
    // Not told, the computer still offers to ask again.
    void sendProductPhoto(ask.id, null, crypto.randomUUID()).catch(() => undefined);
  };
  return <Camera key={ask.id} ask={ask} onClose={onClose} />;
};
