// A popover whose content grows (the years of a calendar) stays against its anchor instead of covering it: placed over it,
// it grows upwards.
import type { RefObject } from "preact";
import { useLayoutEffect } from "preact/hooks";
import { placePopover, type PopoverPlacement } from "./placePopover";

export const useSameSide = (
  ref: RefObject<HTMLElement | null>,
  anchor: Element,
  placement: PopoverPlacement,
): void => {
  useLayoutEffect(() => {
    const popover = ref.current;
    if (!popover) return undefined;
    let height = popover.offsetHeight;
    const isOver = popover.getBoundingClientRect().top < anchor.getBoundingClientRect().top;
    const sizes = new ResizeObserver(() => {
      if (popover.offsetHeight === height) return;
      height = popover.offsetHeight;
      placePopover(anchor, popover, isOver ? { ...placement, side: "top" } : placement);
    });
    sizes.observe(popover);
    return () => sizes.disconnect();
  }, [anchor]);
};
