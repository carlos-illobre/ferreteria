// RF-PN-16, ADR-0051 §3 («Celular»): two fingers on the canvas. The drawing grows or shrinks as the fingers' distance
// does, around the point between them where they started, and that point follows the fingers' middle, so the
// drawing stays under them.
import type { Point } from "../shared/types";
import { type Viewport, viewport } from "./viewport";

export interface Pinch {
  distance: number;
  middle: Point;
  start: Viewport;
}

const middleOf = (one: Point, two: Point): Point => ({ x: (one.x + two.x) / 2, y: (one.y + two.y) / 2 });

// Never 0, so two fingers on the same pixel do not zoom without end.
const distanceOf = (one: Point, two: Point): number => Math.max(1, Math.hypot(two.x - one.x, two.y - one.y));

const start = (one: Point, two: Point, view: Viewport): Pinch => ({
  distance: distanceOf(one, two),
  middle: middleOf(one, two),
  start: view,
});

const viewOf = (pinch: Pinch, one: Point, two: Point): Viewport => {
  const zoomed = viewport.zoomAt(pinch.start, distanceOf(one, two) / pinch.distance, pinch.middle);
  const middle = middleOf(one, two);
  return viewport.panBy(zoomed, { x: middle.x - pinch.middle.x, y: middle.y - pinch.middle.y });
};

export const pinch = { start, viewOf };
