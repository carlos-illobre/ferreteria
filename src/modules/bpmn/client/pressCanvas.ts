// RF-PN-05, CU-22 steps 3 and 4: pressing on the drawing with the mouse. While placing an element, the press puts it
// there. Otherwise a node or an annotation is chosen and starts moving with the others chosen (shift adds it to them
// or takes it out); a lane or the participant is chosen, and its name band moves the participant while the rest of
// it, which covers the drawing, moves the drawing; a line is chosen; the background clears the choice and moves the
// drawing. In the viewer every press moves the drawing.
import { laneBandWidth } from "../shared/laneBounds";
import type { BpmnLimits, BpmnModel, Point } from "../shared/types";
import { type Accepted, acceptChange } from "./acceptChange";
import { addNode } from "./addNode";
import { type CanvasState, type Drag, canvasState } from "./canvasState";
import { boxHolds } from "./boxGeometry";
import { hitTest } from "./hitTest";
import { type PointerAt, reachAt } from "./pointerAt";

export interface Press {
  at: PointerAt;
  isShift: boolean;
  isTouch: boolean;
  isEdit: boolean;
  limits: BpmnLimits;
}

const isShape = (model: BpmnModel, id: string): boolean =>
  [...model.nodes, ...model.annotations].some((shape) => shape.id === id);

const poolOf = (model: BpmnModel, id: string) =>
  model.participants.find((pool) => pool.id === id || pool.lanes.some((lane) => lane.id === id));

const chosenWith = (selected: string[], id: string, isShift: boolean): string[] => {
  if (!isShift) return selected.includes(id) ? selected : [id];
  return selected.includes(id) ? selected.filter((each) => each !== id) : [...selected, id];
};

interface Hit {
  id: string;
  at: PointerAt;
  pan: Drag;
}

// What a press on an element starts: moving the participant from its band, moving the drawing from the rest of it,
// moving the chosen shapes from one of them, or nothing (a line).
const dragOn = (model: BpmnModel, selected: string[], { id, at, pan }: Hit): Drag | null => {
  const pool = poolOf(model, id);
  const move = (ids: string[], from: Point): Drag => ({ kind: "move", ids, from, preview: null });
  if (pool)
    return boxHolds({ ...pool.bounds, width: laneBandWidth }, at.drawing) ? move([pool.id], at.drawing) : pan;
  const ids = selected.filter((each) => isShape(model, each));
  return ids.includes(id) ? move(ids, at.drawing) : null;
};

const place = (state: CanvasState, press: Press): Accepted => {
  const kind = state.creating as NonNullable<CanvasState["creating"]>;
  const added = addNode(state.steps.present, kind, press.at.drawing);
  const accepted = acceptChange(
    state,
    { model: added.model, selected: [added.id], adds: true },
    press.limits,
  );
  return { ...accepted, state: { ...accepted.state, creating: null, pointer: null } };
};

export const pressCanvas = (state: CanvasState, press: Press): Accepted => {
  const { at, isShift, isEdit } = press;
  const pan: Drag = { kind: "pan", from: at.screen, start: state.view };
  if (!isEdit) return { state: { ...state, drag: pan }, refusal: null };
  if (state.creating) return place(state, press);
  const model = canvasState.shown(state);
  const hit = hitTest(model, at.drawing, reachAt(state.view.scale, press.isTouch));
  if (!hit) return { state: { ...state, selected: [], naming: null, drag: pan }, refusal: null };
  const selected = chosenWith(state.selected, hit, isShift);
  const drag = dragOn(model, selected, { id: hit, at, pan });
  return { state: { ...state, selected, naming: null, drag }, refusal: null };
};
