// Where a tooltip goes: below what it is of, or above it where the window ends; or to its right (the collapsed menu). Inside the window.
interface Size {
  width: number;
  height: number;
}
export interface TipPlace {
  of: Pick<DOMRect, "left" | "right" | "top" | "bottom">;
  tip: Size;
  page: Size;
  isRight: boolean;
}
export interface TipSpot {
  left: number;
  top: number;
  side: "below" | "above" | "right";
}

const gap = 10;
const edge = 8;

export const tipSpot = ({ of, tip, page, isRight }: TipPlace): TipSpot => {
  if (isRight) return { left: of.right + gap, top: (of.top + of.bottom - tip.height) / 2, side: "right" };
  const middle = (of.left + of.right - tip.width) / 2;
  const left = Math.max(edge, Math.min(page.width - tip.width - edge, middle));
  const below = of.bottom + gap;
  if (below + tip.height <= page.height) return { left, top: below, side: "below" };
  return { left, top: of.top - gap - tip.height, side: "above" };
};
