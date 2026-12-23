// RF-PN-05, CU-22 step 4: the pointer moving. A move shows the chosen elements at their new place, their lines
// following, once the pointer passed the drag threshold; a resize shows the lane's new height; a pan moves the
// drawing; connecting follows the pointer and marks only an element it may connect to (canConnect). Without a drag,
// the element under the mouse is marked, and the one being placed follows it.
import type { BpmnModel, Point } from "../shared/types";
import { canConnect } from "./canConnect";
import type { CanvasState, Drag } from "./canvasState";
import { hitTest } from "./hitTest";
import { laneOps } from "./laneOps";
import { moveElements } from "./moveElements";
import { dragThreshold, hitReach, type PointerAt } from "./pointerAt";
import { viewport } from "./viewport";

const offset = (from: Point, to: Point): Point => ({
  x: Math.round(to.x - from.x),
  y: Math.round(to.y - from.y),
});

type DragOf<K extends Drag["kind"]> = Extract<Drag, { kind: K }>;
type Step<K extends Drag["kind"]> = (state: CanvasState, drag: DragOf<K>, at: PointerAt) => CanvasState;

const reach = (state: CanvasState): number => hitReach / state.view.scale;

const steps: { [K in Drag["kind"]]: Step<K> } = {
  pan: (state, drag, at) => ({ ...state, view: viewport.panBy(drag.start, offset(drag.from, at.screen)) }),
  connect: (state, drag, at) => {
    const model = state.steps.present;
    const hit = hitTest(model, at.drawing, reach(state));
    const target = hit && canConnect(model, drag.fromId, hit) ? hit : null;
    return { ...state, drag: { ...drag, to: at.drawing, target } };
  },
  resize: (state, drag, at) => {
    const height = drag.height + offset(drag.from, at.drawing).y;
    return { ...state, drag: { ...drag, preview: laneOps.resize(state.steps.present, drag.laneId, height) } };
  },
  move: (state, drag, at) => {
    const by = offset(drag.from, at.drawing);
    const isDrag = drag.preview || Math.hypot(by.x, by.y) * state.view.scale >= dragThreshold;
    return isDrag
      ? { ...state, drag: { ...drag, preview: moveElements(state.steps.present, drag.ids, by) } }
      : state;
  },
};

const hover = (state: CanvasState, model: BpmnModel, at: PointerAt): CanvasState => {
  const hovered = hitTest(model, at.drawing, reach(state));
  return hovered === state.hovered ? state : { ...state, hovered };
};

export const dragPointer = (state: CanvasState, at: PointerAt, isEdit: boolean): CanvasState => {
  const { drag } = state;
  if (drag) return (steps[drag.kind] as Step<typeof drag.kind>)(state, drag as never, at);
  if (state.creating) return { ...state, pointer: at.drawing };
  return isEdit ? hover(state, state.steps.present, at) : state;
};
