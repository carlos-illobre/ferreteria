// Invented canvases for the canvas's tests (ADR-0051 §9): a state open on a model, at real size and in place, and
// where a point of the drawing is when the drawing sits there.
import { defaultBpmnLimits } from "../shared/bpmnLimits";
import type { BpmnLimits, BpmnModel, Point } from "../shared/types";
import { type CanvasState, canvasState } from "./canvasState";
import type { PointerAt } from "./pointerAt";

export const openCanvas = (model: BpmnModel, patch: Partial<CanvasState> = {}): CanvasState => ({
  ...canvasState.open(model, { x: 0, y: 0, scale: 1 }),
  ...patch,
});

export const atPoint = (point: Point): PointerAt => ({ screen: point, drawing: point });

export const fewElements = (maxElements: number): BpmnLimits => ({ ...defaultBpmnLimits, maxElements });
