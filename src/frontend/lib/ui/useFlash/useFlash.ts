import type { RefObject } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import { isMotionReduced } from "../../motion/isMotionReduced";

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

// A shown value that changed flashes once, without rebuilding the screen or replaying its entrances
// (docs/ux/lineamientos.md «Movimiento»; docs/ux/maqueta/fb.css .fb-changed). Not on the first paint;
// only plain values (text, numbers) count, not markup.
export const useFlash = <T extends Element>(
  value: unknown,
  origin: FlashOrigin = "left",
): RefObject<T | null> => {
  const ref = useRef<T | null>(null);
  const shown = typeof value === "object" ? null : value;
  const last = useRef(shown);
  useLayoutEffect(() => {
    if (last.current === shown) return;
    last.current = shown;
    if (!isMotionReduced()) ref.current?.animate(framesOf(origin), DURATION);
  }, [shown]);
  return ref;
};
