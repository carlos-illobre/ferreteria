// Starts the enter transition one frame after mounting, focuses the first field (not on the phone,
// where it would raise the keyboard over the sheet) and gives the focus back when the layer closes.
// While open, it eases to a new height when its content changes.
import { useEffect, useRef, useState } from "preact/hooks";
import { useSizeMorph } from "./useSizeMorph";

export const useEnter = <T extends HTMLElement>(
  isFocusing: boolean,
): { isIn: boolean; ref: { current: T | null } } => {
  const [isIn, setIsIn] = useState(false);
  const ref = useRef<T | null>(null);
  // While it is drawn for the first time: what goes inside may take the focus as soon as it is there.
  const [previous] = useState(() => document.activeElement as HTMLElement | null);
  useSizeMorph(ref);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setIsIn(true));
    if (isFocusing) ref.current?.querySelector<HTMLElement>("[autofocus], input, textarea")?.focus();
    return () => {
      cancelAnimationFrame(frame);
      previous?.focus({ preventScroll: true });
    };
  }, []);
  return { isIn, ref };
};
