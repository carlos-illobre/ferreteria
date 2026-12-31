// RF-EM-04: the photo on its table, as big as fits with its paper and clear room around it.
// Over it, the frames of the texts and the box of the one being written.
import type { JSX, RefObject } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import type { Marking } from "./createMarking";
import type { TextMark } from "./drawing";
import { MarkText } from "./MarkText";
import type { MarkLook } from "./paintMarks";
import { Photo } from "./Photo";
import { pictureFit, type PictureFit } from "./pictureFit";
import styles from "./MarkPicture.module.css";

export interface MarkCanvasProps {
  picture: ImageBitmap;
  marking: Marking;
  look: MarkLook;
  name: string;
  // Written on its paper.
  caption: string;
  // Where the small one it was opened from is.
  cameFrom: DOMRect | null;
  // The window: the cursor goes back to it from a text.
  layer: RefObject<HTMLElement | null>;
}

// Where the picture is, as the window changes.
const useFit = (room: RefObject<HTMLElement | null>, picture: ImageBitmap): PictureFit | null => {
  const [fit, setFit] = useState<PictureFit | null>(null);
  useLayoutEffect(() => {
    const box = room.current;
    if (!box) return undefined;
    const measure = (): void =>
      setFit(pictureFit.in({ width: box.clientWidth, height: box.clientHeight }, picture));
    const watcher = new ResizeObserver(measure);
    watcher.observe(box);
    measure();
    return () => watcher.disconnect();
  }, []);
  return fit;
};

const isText = (mark: { kind: string }): mark is TextMark => mark.kind === "text";

const Texts = ({ marking, look, layer, fit }: MarkCanvasProps & { fit: PictureFit }): JSX.Element => {
  const writing = marking.writing.value;
  const texts = marking.tool.value === "text" ? marking.shown.value.filter(isText) : [];
  return (
    <>
      {texts.map((mark, at) => (
        <MarkText
          key={at}
          mark={mark}
          box={look.boxOf(mark)}
          fit={fit}
          marking={mark === writing ? marking : null}
          layer={layer}
        />
      ))}
    </>
  );
};

export const MarkCanvas = (props: MarkCanvasProps): JSX.Element => {
  const room = useRef<HTMLDivElement>(null);
  const fit = useFit(room, props.picture);
  return (
    <div class={styles.table}>
      <div ref={room} class={styles.room}>
        {fit && <Photo {...props} fit={fit} />}
        {fit && <Texts {...props} fit={fit} />}
      </div>
    </div>
  );
};
