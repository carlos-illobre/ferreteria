export interface PopoverPlacement {
  side?: "bottom" | "top" | "right";
  isAlignedRight?: boolean;
}

interface Spot {
  x: number;
  y: number;
  isUp: boolean;
}

const MARGIN = 12;

const spotFor = (
  side: PopoverPlacement["side"],
  r: DOMRect,
  size: { width: number; height: number },
): Spot => {
  if (side === "right")
    return { x: r.right + 8, y: Math.min(r.top, innerHeight - size.height - MARGIN), isUp: false };
  if (side === "top") return { x: r.left, y: r.top - size.height - 8, isUp: true };
  const x = Math.min(r.left, innerWidth - size.width - MARGIN);
  const fitsBelow = r.bottom + 6 + size.height <= innerHeight - MARGIN;
  return fitsBelow ? { x, y: r.bottom + 6, isUp: false } : { x, y: r.top - size.height - 6, isUp: true };
};

// Same rules as the mockup (kit/frame.js popover): below the anchor, flipped up when it does not fit.
export const placePopover = (anchor: Element, popover: HTMLElement, placement: PopoverPlacement): boolean => {
  const r = anchor.getBoundingClientRect();
  const size = { width: popover.offsetWidth, height: popover.offsetHeight };
  const spot = spotFor(placement.side, r, size);
  const x = placement.isAlignedRight ? r.right - size.width : spot.x;
  popover.style.left = `${Math.max(MARGIN, x)}px`;
  popover.style.top = `${Math.max(MARGIN, spot.y)}px`;
  return spot.isUp;
};
