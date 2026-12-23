// RF-PN-18: the keys reach an element that may be off the screen (only what is on it is drawn, visiblePart): the
// drawing moves the least that brings its box in, with a margin; a box larger than the screen shows its top left. A
// box already in, or a screen not measured yet, leaves the drawing where it is.
import type { Bounds } from "../shared/types";
import { screenBox } from "./screenBox";
import type { ScreenSize, Viewport } from "./viewport";

const margin = 24;

// How far one side must move: start and length of the box, the screen's length, all on the screen.
const shiftOn = (start: number, length: number, room: number): number => {
  if (start < margin || length > room - 2 * margin) return margin - start;
  const end = start + length;
  return end > room - margin ? room - margin - end : 0;
};

export const revealBox = (view: Viewport, box: Bounds, screen: ScreenSize): Viewport => {
  if (!screen.width || !screen.height) return view;
  const seen = screenBox(box, view);
  const x = shiftOn(seen.x, seen.width, screen.width);
  const y = shiftOn(seen.y, seen.height, screen.height);
  return x || y ? { ...view, x: view.x + x, y: view.y + y } : view;
};
