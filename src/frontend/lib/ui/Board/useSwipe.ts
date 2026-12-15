import type { RefObject } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { dragTrack, slideTrack, type PhoneParts } from "./slideTrack";

interface Swipe {
  x: number;
  y: number;
  t: number;
  dx: number;
  isSideways: boolean;
}

export interface SwipeOptions {
  parts: () => PhoneParts;
  active: RefObject<number>;
  count: number;
  onGo: (index: number) => void;
}

// Where a sideways swipe ends: the next or previous column past a fifth of the width or when quick.
const nextOf = (s: Swipe, width: number): number => {
  const speed = s.dx / Math.max(1, Date.now() - s.t);
  if (s.dx < -width * 0.22 || speed < -0.5) return 1;
  if (s.dx > width * 0.22 || speed > 0.5) return -1;
  return 0;
};

// Is the gesture sideways (a swipe) or down (a scroll)? Undecided under 10 px.
const axisOf = (dx: number, dy: number): "x" | "y" | null => {
  if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) return "x";
  return Math.abs(dy) > 10 ? "y" : null;
};

interface Session {
  view: HTMLElement;
  get: () => SwipeOptions;
  swipe: Swipe | null;
  swallow: boolean;
}

// The distance swiped sideways, or null while undecided or when it is a scroll.
const sideways = (s: Session, e: PointerEvent): number | null => {
  const swipe = s.swipe;
  if (!swipe) return null;
  const dx = e.clientX - swipe.x;
  const axis = swipe.isSideways ? "x" : axisOf(dx, e.clientY - swipe.y);
  if (axis === "y") s.swipe = null;
  return axis === "x" ? dx : null;
};

const move = (s: Session, e: PointerEvent): void => {
  const dx = sideways(s, e);
  if (dx === null || !s.swipe) return;
  if (!s.swipe.isSideways) s.view.setPointerCapture(e.pointerId);
  s.swipe.isSideways = true;
  s.swipe.dx = dx;
  const o = s.get();
  dragTrack(o.parts(), { index: o.active.current ?? 0, count: o.count, dx });
};

const end = (s: Session): void => {
  const swipe = s.swipe;
  s.swipe = null;
  if (!swipe?.isSideways) return;
  s.swallow = true;
  setTimeout(() => (s.swallow = false));
  const o = s.get();
  const now = o.active.current ?? 0;
  const next = Math.max(0, Math.min(o.count - 1, now + nextOf(swipe, s.view.clientWidth)));
  slideTrack(o.parts(), next, false);
  o.onGo(next);
};

const listen = (s: Session): (() => void) => {
  const on: [string, (e: never) => void, boolean][] = [
    [
      "pointerdown",
      (e: PointerEvent) =>
        (s.swipe = { x: e.clientX, y: e.clientY, t: Date.now(), dx: 0, isSideways: false }),
      false,
    ],
    ["pointermove", (e: PointerEvent) => move(s, e), false],
    ["pointerup", () => end(s), false],
    ["pointercancel", () => end(s), false],
    ["click", (e: MouseEvent) => s.swallow && e.stopPropagation(), true],
  ];
  on.forEach(([type, fn, capture]) => s.view.addEventListener(type, fn as EventListener, capture));
  return () =>
    on.forEach(([type, fn, capture]) => s.view.removeEventListener(type, fn as EventListener, capture));
};

// Phone: a sideways swipe changes the column (docs/ux/maqueta/fb.js «Phone»); the tap that ends it
// does not open a card.
export const useSwipe = (viewRef: RefObject<HTMLElement | null>, options: SwipeOptions): void => {
  const latest = useRef(options);
  latest.current = options;
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return undefined;
    return listen({ view, get: () => latest.current, swipe: null, swallow: false });
  }, []);
};
