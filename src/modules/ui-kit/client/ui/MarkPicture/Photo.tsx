// RF-EM-04: the picture as a printed photo, so nobody takes it for the screen it shows: its paper with what it is, and the canvas inside, which
// has the picture's own dots and the page only shows smaller or bigger. The paper is of the page: nothing of it goes into the picture.
import type { CanvasHTMLAttributes, JSX, RefObject } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import { isMotionReduced } from "../../motion/isMotionReduced";
import type { PictureSpot } from "./drawing";
import { growFrom } from "./growFrom";
import type { MarkCanvasProps } from "./MarkCanvas";
import { paintPicture } from "./markedPicture";
import { pictureFit, type PictureFit } from "./pictureFit";
import styles from "./MarkPicture.module.css";

export interface PhotoProps extends MarkCanvasProps {
  fit: PictureFit;
}

// How much a hand moves without meaning it, as seen on the screen.
const slackSeen = 5;

const pressesOf = ({ picture, marking, layer, fit }: PhotoProps): CanvasHTMLAttributes<HTMLCanvasElement> => {
  // Measured each time: the window may change halfway, or the photo be still growing.
  const spotIn = (event: PointerEvent): ((one: PointerEvent) => PictureSpot) => {
    const box = (event.currentTarget as Element).getBoundingClientRect();
    const seen = pictureFit.in(box, picture);
    return ({ clientX, clientY }) =>
      pictureFit.spotAt({ x: clientX - box.left, y: clientY - box.top }, seen, picture);
  };
  const down = (event: PointerEvent): void => {
    // Not a second finger, nor the other button.
    if (!event.isPrimary || event.button !== 0) return;
    marking.down({
      spot: spotIn(event)(event),
      size: pictureFit.penSize(fit, picture),
      slack: slackSeen / fit.scale,
    });
    layer.current?.focus();
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
  };
  const move = (event: PointerEvent): void => {
    if (!event.isPrimary) return;
    const passed = event.getCoalescedEvents();
    marking.move((passed.length > 0 ? passed : [event]).map(spotIn(event)));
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

const useGrowth = (photo: RefObject<HTMLElement | null>, cameFrom: DOMRect | null): void =>
  useLayoutEffect(() => {
    if (!photo.current || !cameFrom || isMotionReduced()) return;
    const start = growFrom(cameFrom, photo.current.getBoundingClientRect());
    const look = getComputedStyle(photo.current);
    photo.current.animate([{ transform: start }, { transform: "none" }], {
      duration: parseFloat(look.getPropertyValue("--time-nav")),
      easing: look.getPropertyValue("--ease"),
    });
  }, []);

export const Photo = (props: PhotoProps): JSX.Element => {
  const { picture, marking, look, fit } = props;
  const photo = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const marks = marking.shown.value;
  useLayoutEffect(() => {
    const pen = canvas.current?.getContext("2d");
    if (pen) paintPicture(pen, picture, { marks, look });
  }, [marks]);
  useGrowth(photo, props.cameFrom);
  const place = {
    left: `${fit.left}px`,
    top: `${fit.top}px`,
    width: `${picture.width * fit.scale}px`,
    height: `${picture.height * fit.scale}px`,
  };
  return (
    <div ref={photo} class={styles.photo} style={place}>
      <span class={styles.paper}>
        <span class={styles.caption}>{props.caption}</span>
      </span>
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
    </div>
  );
};
