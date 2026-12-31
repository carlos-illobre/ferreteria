// CU-17 RF-EM-04 RF-GE-13: a report's capture, big, to mark it; marks not kept are asked about before they are lost.
import type { Signal } from "@preact/signals";
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { DiscardDialog } from "@domain/DiscardButton/DiscardDialog";
import { imageSizes } from "@lib/image/imageSizes";
import type { Drawing } from "@modules/ui-kit/client/ui/MarkPicture/drawing";
import { MarkPicture } from "@modules/ui-kit/client/ui/MarkPicture/MarkPicture";
import type { DraftShot } from "./ReportShots";

export interface OpenShot {
  shot: DraftShot;
  // As it is now; the capture's own changes with «Listo».
  drawing: Signal<Drawing>;
  // Where the small one is.
  cameFrom: DOMRect;
}

export interface MarkShotProps extends OpenShot {
  onMarked: (shot: DraftShot, image: Blob, drawing: Drawing) => void;
  onClose: () => void;
}

export const MarkShot = ({ shot, drawing, cameFrom, onMarked, onClose }: MarkShotProps): JSX.Element => {
  const [isAsking, setIsAsking] = useState(false);
  return (
    <>
      <MarkPicture
        name={`Marcar la captura «${shot.name}»`}
        caption={`Captura de «${shot.name}»`}
        cameFrom={cameFrom}
        picture={shot.unmarked}
        drawing={drawing}
        isChanged={() => drawing.peek() !== shot.drawing}
        quality={imageSizes.screenshot.quality}
        onDone={(image) => {
          onMarked(shot, image, drawing.peek());
          onClose();
        }}
        onClose={(hasChanges) => (hasChanges ? setIsAsking(true) : onClose())}
      />
      {isAsking && <DiscardDialog onClose={() => setIsAsking(false)} onDiscard={onClose} />}
    </>
  );
};
