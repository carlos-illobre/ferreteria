// docs/ux/lineamientos.md «Movimiento»: a value that changes on screen flashes once.
import type { RefObject } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import { isMotionReduced } from "@modules/ui-kit/client/motion/isMotionReduced";

export type FlashOrigin = "left" | "right" | "center";

const DURATION = 480;

const framesOf = (origin: FlashOrigin): Keyframe[] => {
  const root = getComputedStyle(document.documentElement);
  const ease = root.getPropertyValue("--ease").trim() || "ease";
  const color = root.getPropertyValue("--brand-text").trim();
  const transformOrigin = `${origin} center`;
  return [
    { transform: "none", transformOrigin, easing: ease },
    { transform: "scale(1.06)", color, transformOrigin, easing: ease, offset: 0.35 },
    { transform: "none", transformOrigin },
  ];
};

// What the element shows: a plain value (text, a number) as it is; markup (a <Money>) by its text, once drawn.
const shownOf = (value: unknown, element: Element | null): unknown =>
  value !== null && typeof value === "object" ? (element?.textContent ?? null) : value;

// Before the first paint.
const UNSEEN = Symbol("unseen");

// A shown value that changed flashes once, without rebuilding the screen or replaying its entrances
// (docs/ux/lineamientos.md «Movimiento»). Not on the first paint.
export const useFlash = <T extends Element>(
  value: unknown,
  origin: FlashOrigin = "left",
): RefObject<T | null> => {
  const ref = useRef<T | null>(null);
  const last = useRef<unknown>(UNSEEN);
  useLayoutEffect(() => {
    const shown = shownOf(value, ref.current);
    const before = last.current;
    last.current = shown;
    if (before === UNSEEN || before === shown) return;
    if (!isMotionReduced()) ref.current?.animate(framesOf(origin), DURATION);
  });
  return ref;
};
