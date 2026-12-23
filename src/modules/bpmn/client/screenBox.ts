// A box of the drawing as it is on the screen (ADR-0051 §3), for what the canvas draws at screen size over it: the
// buttons beside the chosen element and its text box.
import type { Bounds } from "../shared/types";
import type { Viewport } from "./viewport";

export const screenBox = ({ x, y, width, height }: Bounds, view: Viewport): Bounds => ({
  x: x * view.scale + view.x,
  y: y * view.scale + view.y,
  width: width * view.scale,
  height: height * view.scale,
});
