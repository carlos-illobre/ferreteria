import { useEffect, useRef, useState } from "preact/hooks";
import { useEntersByTransition } from "../../motion/useEntersByTransition";
import { useSizeMorph } from "./useSizeMorph";

// Starts the enter transition one frame after mounting, focuses the first field (not on the phone,
// where it would raise the keyboard over the sheet) and gives the focus back when the layer closes.
// Opened inside a View Transition, it starts in place: the transition brings it in. While open, it
// eases to a new height when its content changes.
export const useEnter = <T extends HTMLElement>(
  isFocusing: boolean,
): { isIn: boolean; ref: { current: T | null } } => {
  const [isIn, setIsIn] = useState(useEntersByTransition());
  const ref = useRef<T | null>(null);
  useSizeMorph(ref);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const frame = requestAnimationFrame(() => setIsIn(true));
    if (isFocusing) ref.current?.querySelector<HTMLElement>("[autofocus], input, textarea")?.focus();
    return () => {
      cancelAnimationFrame(frame);
      previous?.focus({ preventScroll: true });
    };
  }, []);
  return { isIn, ref };
};
