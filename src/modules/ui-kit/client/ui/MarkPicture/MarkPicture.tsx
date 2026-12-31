// RF-EM-04: a picture over the whole window to draw on it: freehand, arrows and texts. The one piece for it: whoever uses it keeps the drawing,
// so it goes on where it was, and gets the picture with the marks drawn in. It comes in a file of its own: import it from here, with import().
import type { Signal } from "@preact/signals";
import { createPortal, type JSX, type RefObject } from "preact";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import { backCloses } from "../FullScreen/backCloses";
import { useCursor } from "../FullScreen/useCursor";
import { useLayer } from "../useLayer/useLayer";
import { createMarking, type Marking } from "./createMarking";
import type { Drawing } from "./drawing";
import { MarkBar } from "./MarkBar";
import { MarkCanvas } from "./MarkCanvas";
import { markedPicture } from "./markedPicture";
import { markKeys } from "./markKeys";
import { markLook } from "./markLook";
import type { MarkLook } from "./paintMarks";
import styles from "./MarkPicture.module.css";

export interface MarkPictureProps {
  // Read aloud.
  name: string;
  // Written on the paper around it: what tells it from the screen it shows.
  caption: string;
  // Where on the window the small one that was pressed is: it grows from there.
  cameFrom?: DOMRect | null;
  // Without marks.
  picture: Blob;
  drawing: Signal<Drawing>;
  // It has marks that would be lost.
  isChanged: () => boolean;
  // Of the WebP it gives, from 0 to 1.
  quality: number;
  // The picture with the drawing as it is; without marks, the same one that came.
  onDone: (image: Blob) => void;
  // hasChanges: whoever uses it asks first, and it stays open meanwhile.
  onClose: (hasChanges: boolean) => void;
}

// One that cannot be read closes it.
const useBitmap = ({ picture, onClose }: MarkPictureProps): ImageBitmap | null => {
  const [bitmap, setBitmap] = useState<ImageBitmap | null>(null);
  useEffect(() => {
    const coming = createImageBitmap(picture);
    coming.then(setBitmap, () => onClose(false));
    return () =>
      void coming.then(
        (one) => one.close(),
        () => undefined,
      );
  }, []);
  return bitmap;
};

// Esc, «Cancelar» and the phone's back.
const useLeaving = (marking: Marking, props: MarkPictureProps): (() => void) => {
  const latest = useRef(props);
  latest.current = props;
  const leave = (): boolean => {
    marking.leaveText();
    const hasChanges = latest.current.isChanged();
    latest.current.onClose(hasChanges);
    return hasChanges;
  };
  useLayer(leave);
  useLayoutEffect(() => backCloses(leave), []);
  // Drawn again for another window (a tablet that turns), the text being written stays.
  useLayoutEffect(() => marking.leaveText, []);
  return leave;
};

const useKeys = (layer: RefObject<HTMLElement | null>, { undo }: Marking): void =>
  useLayoutEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.target instanceof HTMLTextAreaElement || !markKeys.isUndo(event)) return;
      event.preventDefault();
      undo();
    };
    layer.current?.addEventListener("keydown", onKeyDown);
    return () => layer.current?.removeEventListener("keydown", onKeyDown);
  }, []);

interface OpenProps extends MarkPictureProps {
  layer: RefObject<HTMLDivElement | null>;
  bitmap: ImageBitmap;
}

const Open = (props: OpenProps): JSX.Element => {
  const { name, caption, cameFrom = null, picture, drawing, quality, onDone, layer, bitmap } = props;
  const look = useMemo((): MarkLook => markLook(document.body, bitmap), []);
  const marking = useMemo(() => createMarking({ drawing, boxOf: look.boxOf }), []);
  const [isBusy, setIsBusy] = useState(false);
  const leave = useLeaving(marking, props);
  useKeys(layer, marking);
  const finish = async (): Promise<void> => {
    marking.leaveText();
    setIsBusy(true);
    const { marks } = drawing.peek();
    onDone(marks.length > 0 ? await markedPicture(bitmap, { marks, look }, quality) : picture);
  };
  return (
    <div class={styles.inside}>
      <MarkBar
        marking={marking}
        canUndo={drawing.value.before !== null}
        isBusy={isBusy}
        onDone={() => void finish()}
        onCancel={leave}
      />
      <MarkCanvas {...{ picture: bitmap, marking, look, name, layer, caption, cameFrom }} />
    </div>
  );
};

export const MarkPicture = (props: MarkPictureProps): JSX.Element => {
  const layer = useRef<HTMLDivElement>(null);
  const bitmap = useBitmap(props);
  // Until the picture is there, Esc is its own already, and not of the window behind.
  useLayer(() => props.onClose(false));
  useCursor(layer);
  return createPortal(
    <div
      ref={layer}
      class={styles.layer}
      role="dialog"
      aria-modal="true"
      aria-label={props.name}
      tabIndex={-1}
    >
      {bitmap && <Open {...props} {...{ layer, bitmap }} />}
    </div>,
    document.body,
  );
};
