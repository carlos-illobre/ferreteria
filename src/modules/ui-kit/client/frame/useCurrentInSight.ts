// The section one is in stays in sight in the side menu, however little room the menu has (a low window, a longer foot).
import type { RefObject } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";

export const useCurrentInSight = (current: string | undefined): RefObject<HTMLDivElement | null> => {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    // It tells once on its own, as soon as it is laid out.
    const sizes = new ResizeObserver(() =>
      box.querySelector("[aria-current=true]")?.scrollIntoView({ block: "nearest" }),
    );
    sizes.observe(box);
    return () => sizes.disconnect();
  }, [current]);
  return ref;
};
