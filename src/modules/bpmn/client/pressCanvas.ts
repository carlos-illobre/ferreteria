// RF-PN-05, CU-22 steps 3 and 4: pressing on the drawing with the mouse. While placing an element, the press puts it
// there. Otherwise a node or an annotation is chosen and starts moving with the others chosen (shift adds it to them
// or takes it out); a lane or the participant is chosen and moves the participant; a line is chosen; the background
// clears the choice and moves the drawing. In the viewer every press moves the drawing.
import type { BpmnLimits, BpmnModel } from "../shared/types";
import { type Accepted, acceptChange } from "./acceptChange";
import { addNode } from "./addNode";
import { type CanvasState, type Drag, canvasState } from "./canvasState";
import { hitTest } from "./hitTest";
import { hitReach, type PointerAt } from "./pointerAt";

export interface Press {
  at: PointerAt;
  isShift: boolean;
  isEdit: boolean;
  limits: BpmnLimits;
}

const isShape = (model: BpmnModel, id: string): boolean =>
  [...model.nodes, ...model.annotations].some((shape) => shape.id === id);

const poolOf = (model: BpmnModel, id: string): string | undefined =>
  model.participants.find((pool) => pool.id === id || pool.lanes.some((lane) => lane.id === id))?.id;

const chosenWith = (selected: string[], id: string, isShift: boolean): string[] => {
  if (!isShift) return selected.includes(id) ? selected : [id];
  return selected.includes(id) ? selected.filter((each) => each !== id) : [...selected, id];
};

// The ids a press on hit starts moving: the participant, for itself or a lane, or the chosen shapes.
const movedBy = (model: BpmnModel, selected: string[], hit: string): string[] => {
  const pool = poolOf(model, hit);
  if (pool) return [pool];
  const ids = selected.filter((id) => isShape(model, id));
  return ids.includes(hit) ? ids : [];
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
  const hit = hitTest(model, at.drawing, hitReach / state.view.scale);
  if (!hit) return { state: { ...state, selected: [], naming: null, drag: pan }, refusal: null };
  const selected = chosenWith(state.selected, hit, isShift);
  const ids = movedBy(model, selected, hit);
  const drag: Drag | null = ids.length ? { kind: "move", ids, from: at.drawing, preview: null } : null;
  return { state: { ...state, selected, naming: null, drag }, refusal: null };
};
