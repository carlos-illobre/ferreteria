import { useEffect, useRef, useState } from "preact/hooks";

// Starts the enter transition one frame after mounting, focuses the first field and gives the
// focus back to whatever had it when the layer closes.
export const useEnter = <T extends HTMLElement>(): { isIn: boolean; ref: { current: T | null } } => {
  const [isIn, setIsIn] = useState(false);
  const ref = useRef<T | null>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const frame = requestAnimationFrame(() => setIsIn(true));
    ref.current?.querySelector<HTMLElement>("[autofocus], input, textarea")?.focus();
    return () => {
      cancelAnimationFrame(frame);
      previous?.focus({ preventScroll: true });
    };
  }, []);
  return { isIn, ref };
};
