// Where the pointer is (ADR-0051 §3): on the screen, relative to the canvas, and in the drawing.
import type { Point } from "../shared/types";
import type { HitReach } from "./hitTest";
import { type Viewport, viewport } from "./viewport";

export interface PointerAt {
  screen: Point;
  drawing: Point;
}

// The distance, on the screen, a press must travel before it is a drag and not a click.
export const dragThreshold = 3;

// How far from a shape or a line a press still reaches it, on the screen.
export const hitReach = 6;

// A finger reaches a line half of a 44 px target away (RNF-06); shapes keep the mouse's reach, and win over lines.
export const fingerLineReach = 22;

// The reach in the drawing at a scale, for a finger or the mouse.
export const reachAt = (scale: number, isTouch: boolean): HitReach => ({
  shape: hitReach / scale,
  line: (isTouch ? fingerLineReach : hitReach) / scale,
});

export const pointerAt = (view: Viewport, screen: Point): PointerAt => ({
  screen,
  drawing: viewport.toDrawing(view, screen),
});
