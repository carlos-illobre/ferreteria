import type { RefObject } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import { bump } from "./boardMotion";

// A count that changed jumps (docs/ux/maqueta/fb.css kbBump); not on the first paint.
export const useBump = <T extends Element>(value: number): RefObject<T | null> => {
  const ref = useRef<T | null>(null);
  const last = useRef(value);
  useLayoutEffect(() => {
    if (last.current === value) return;
    last.current = value;
    bump(ref.current);
  }, [value]);
  return ref;
};
