// RF-GE-18: two fingers enlarge the document, and one moves it, as any scroll. Not the browser's own pinch: it would leave the whole app
// enlarged on closing, and «Cerrar» out of sight.
import type { RefObject } from "preact";
import { useLayoutEffect } from "preact/hooks";
import { type Pinch, pinchZoom, type Spot } from "./pinchZoom";

export interface PinchBoxes {
  // What scrolls, and what grows in it.
  box: RefObject<HTMLDivElement | null>;
  paper: RefObject<HTMLDivElement | null>;
}

interface Fingers {
  apart: number;
  middle: Spot;
}

const fingersOf = ({ touches }: TouchEvent, box: Element): Fingers | null => {
  const [one, other] = touches;
  if (!one || !other) return null;
  const { left, top } = box.getBoundingClientRect();
  return {
    apart: Math.max(1, Math.hypot(one.clientX - other.clientX, one.clientY - other.clientY)),
    middle: { x: (one.clientX + other.clientX) / 2 - left, y: (one.clientY + other.clientY) / 2 - top },
  };
};

const listenPinch = (box: HTMLElement, paper: HTMLElement): (() => void) => {
  const listening = new AbortController();
  let zoom = 1;
  let before: Fingers | null = null;
  const move = (pinch: Pinch): void => {
    const view = pinchZoom.pinched({ zoom, left: box.scrollLeft, top: box.scrollTop }, pinch);
    zoom = view.zoom;
    paper.style.width = `${zoom * 100}%`;
    box.scrollTo({ left: view.left, top: view.top, behavior: "instant" });
  };
  const onTouch = (event: TouchEvent): void => {
    const now = fingersOf(event, box);
    if (now && before) move({ times: now.apart / before.apart, from: before.middle, to: now.middle });
    // The browser's own zoom; a scroll already going cannot be stopped.
    if (now && event.cancelable) event.preventDefault();
    before = now;
  };
  for (const touch of ["touchstart", "touchmove", "touchend", "touchcancel"] as const)
    box.addEventListener(touch, onTouch, { passive: false, signal: listening.signal });
  return () => listening.abort();
};

export const usePinch = ({ box, paper }: PinchBoxes): void =>
  useLayoutEffect(
    () => (box.current && paper.current ? listenPinch(box.current, paper.current) : undefined),
    [],
  );
