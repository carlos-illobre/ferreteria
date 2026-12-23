// RF-PN-16, CU-22 step 3: where the buttons beside the chosen element go, on the screen: in rows of three, starting
// at the top right of its box, a gap away; to its left when they would leave the canvas on the right; always inside
// the canvas, so a lane or a participant larger than the screen still shows them. size and gap: a button's side and
// the room between two (bigger for a finger, ElementPad).
import type { Bounds, Point } from "../shared/types";
import type { ScreenSize } from "./viewport";

const columns = 3;
const away = 10;

export interface PadPlace {
  size: number;
  gap: number;
  box: Bounds;
  screen: ScreenSize;
}

const within = (value: number, length: number, room: number): number =>
  Math.max(0, Math.min(value, room - length));

export const padLayout = (count: number, { size, gap, box, screen }: PadPlace): Point[] => {
  const width = Math.min(count, columns) * (size + gap) - gap;
  const height = Math.ceil(count / columns) * (size + gap) - gap;
  const right = box.x + box.width + away;
  const x = within(right + width <= screen.width ? right : box.x - away - width, width, screen.width);
  const y = within(box.y, height, screen.height);
  return Array.from({ length: count }, (_, at) => ({
    x: x + (at % columns) * (size + gap),
    y: y + Math.floor(at / columns) * (size + gap),
  }));
};
