// RF-GE-18 RF-EM-04: the cursor on what covers the window, and back where it was on closing.
import type { RefObject } from "preact";
import { useLayoutEffect, useState } from "preact/hooks";

export const useCursor = (box: RefObject<HTMLElement | null>): void => {
  const [previous] = useState(() => document.activeElement as HTMLElement | null);
  useLayoutEffect(() => {
    box.current?.focus();
    return () => previous?.focus({ preventScroll: true });
  }, []);
};
