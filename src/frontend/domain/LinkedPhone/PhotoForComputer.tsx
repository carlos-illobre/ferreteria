// RF-GE-19 RF-US-04 ADR-0006 ADR-0030 §2: the phone hears the computer's asks for a photo, over any screen.
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { windowsApart } from "../WindowsApart/windowsApart";
import { listenPhotoAsk, sendPhotoClosed } from "./linkedPhoneApi";
import { nextPhotoAsk, type PhotoAsk } from "./nextPhotoAsk";

const Camera = windowsApart.of(
  () => import("./PhotoAskCamera"),
  (file) => file.PhotoAskCamera,
);

// The computer's cancel closes the camera; closed here without a photo, the computer is told.
export const PhotoForComputer = (): JSX.Element | null => {
  const [ask, setAsk] = useState<PhotoAsk | null>(null);
  useEffect(() => listenPhotoAsk((heard) => setAsk((open) => nextPhotoAsk(open, heard))), []);
  if (!ask) return null;
  const { id, purpose } = ask;
  const onOver = (): void => setAsk(null);
  const onClose = (): void => {
    onOver();
    // Not told, the computer still offers to ask again.
    void sendPhotoClosed({ id, purpose }).catch(() => undefined);
  };
  return <Camera key={id} {...{ ask, onOver, onClose }} />;
};
