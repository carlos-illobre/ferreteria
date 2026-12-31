// RF-EM-04: the picture as big as fits, with its marks: the canvas has the picture's own dots and the page only shows it smaller or bigger.
// Over it, the frames of the texts and the box of the one being written.
import type { CanvasHTMLAttributes, JSX, RefObject } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import type { Marking } from "./createMarking";
import type { PictureSpot, TextMark } from "./drawing";
import { paintPicture } from "./markedPicture";
import { MarkText } from "./MarkText";
import type { MarkLook } from "./paintMarks";
import { pictureFit, type PictureFit } from "./pictureFit";
import styles from "./MarkPicture.module.css";

export interface MarkCanvasProps {
  picture: ImageBitmap;
  marking: Marking;
  look: MarkLook;
  name: string;
  // The window: the cursor goes back to it from a text.
  layer: RefObject<HTMLElement | null>;
}

// How much a hand moves without meaning it, as seen on the screen.
const slackSeen = 5;

const pressesOf = ({ picture, marking, layer }: MarkCanvasProps): CanvasHTMLAttributes<HTMLCanvasElement> => {
  // Measured each time: the window may change halfway.
  const fitOf = (event: PointerEvent): { fit: PictureFit; spot: (one: PointerEvent) => PictureSpot } => {
    const box = (event.currentTarget as Element).getBoundingClientRect();
    const fit = pictureFit.in(box, picture);
    const spot = ({ clientX, clientY }: PointerEvent): PictureSpot =>
      pictureFit.spotAt({ x: clientX - box.left, y: clientY - box.top }, fit, picture);
    return { fit, spot };
  };
  const down = (event: PointerEvent): void => {
    // Not a second finger, nor the other button.
    if (!event.isPrimary || event.button !== 0) return;
    const { fit, spot } = fitOf(event);
    marking.down({
      spot: spot(event),
      size: pictureFit.penSize(fit, picture),
      slack: slackSeen / fit.scale,
    });
    layer.current?.focus();
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
  };
  const move = (event: PointerEvent): void => {
    if (!event.isPrimary) return;
    const { spot } = fitOf(event);
    const passed = event.getCoalescedEvents();
    marking.move((passed.length > 0 ? passed : [event]).map(spot));
  };
  const ending = (end: () => void) => (event: PointerEvent) => {
    if (event.isPrimary) end();
  };
  return {
    onPointerDown: down,
    onPointerMove: move,
    onPointerUp: ending(marking.up),
    onPointerCancel: ending(marking.cancel),
    // The browser would take the cursor out of the text that this press opens.
    onMouseDown: (event) => event.preventDefault(),
  };
};

// Where the picture is, as the window changes.
const useFit = (stage: RefObject<HTMLElement | null>, picture: ImageBitmap): PictureFit | null => {
  const [fit, setFit] = useState<PictureFit | null>(null);
  useLayoutEffect(() => {
    const box = stage.current;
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
  const { picture, marking, look } = props;
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const fit = useFit(stage, picture);
  const marks = marking.shown.value;
  useLayoutEffect(() => {
    const pen = canvas.current?.getContext("2d");
    if (pen) paintPicture(pen, picture, { marks, look });
  }, [marks]);
  return (
    <div ref={stage} class={styles.stage}>
      <canvas
        ref={canvas}
        class={styles.canvas}
        width={picture.width}
        height={picture.height}
        role="img"
        aria-label={props.name}
        data-tool={marking.tool.value}
        {...pressesOf(props)}
      />
      {fit && <Texts {...props} fit={fit} />}
    </div>
  );
};
