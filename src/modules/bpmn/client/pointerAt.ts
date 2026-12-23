// Where the pointer is (ADR-0051 §3): on the screen, relative to the canvas, and in the drawing.
import type { Point } from "../shared/types";
import { type Viewport, viewport } from "./viewport";

export interface PointerAt {
  screen: Point;
  drawing: Point;
}

// The distance, on the screen, a press must travel before it is a drag and not a click.
export const dragThreshold = 3;

// How far from a shape or a line a press still reaches it, on the screen.
export const hitReach = 6;

export const pointerAt = (view: Viewport, screen: Point): PointerAt => ({
  screen,
  drawing: viewport.toDrawing(view, screen),
});
