// RF-PN-05, RF-PN-11, CU-22: what the host asks the canvas through its ref, and what the text box and the wheel do.
// Undo and redo walk the steps and drop what was chosen; zooming keeps the screen's centre (or the pointer) still;
// adding a lane is checked against the limits; loading a file reads it with the host's limits and, when it is
// accepted, replaces the drawing as one step that can be undone, fitted to the screen.
import { readBpmn } from "../shared/readBpmn";
import type { BpmnLimits, BpmnRead, BpmnRefusal, Point } from "../shared/types";
import { type Accepted, acceptChange } from "./acceptChange";
import type { CanvasState, PlacedKind } from "./canvasState";
import { editHistory } from "./editHistory";
import { laneOps } from "./laneOps";
import { rename } from "./rename";
import { type ScreenSize, viewport } from "./viewport";

const calm = (state: CanvasState): CanvasState => ({
  ...state,
  selected: [],
  drag: null,
  naming: null,
  creating: null,
});

const undo = (state: CanvasState): CanvasState => calm({ ...state, steps: editHistory.undo(state.steps) });
const redo = (state: CanvasState): CanvasState => calm({ ...state, steps: editHistory.redo(state.steps) });

const zoom = (state: CanvasState, factor: number, at: Point): CanvasState => ({
  ...state,
  view: viewport.zoomAt(state.view, factor, at),
});

// A wheel step of 100 (one notch of a mouse) zooms by about 18 %; a line or a page counts as more.
const wheelUnits = [1, 16, 400];
const wheelFactor = (deltaY: number, deltaMode: number): number =>
  Math.exp((-deltaY * (wheelUnits[deltaMode] ?? 1)) / 600);

const fit = (state: CanvasState, screen: ScreenSize): CanvasState => ({
  ...state,
  view: viewport.fit(state.steps.present, screen),
});

const addLane = (state: CanvasState, limits: BpmnLimits): Accepted => {
  const added = laneOps.add(state.steps.present);
  return acceptChange(calm(state), { model: added.model, selected: [added.id], adds: true }, limits);
};

const startCreate = (state: CanvasState, kind: PlacedKind | null): CanvasState => ({
  ...calm(state),
  creating: kind,
});

const commitName = (state: CanvasState, id: string, text: string): CanvasState => {
  const steps = editHistory.record(state.steps, rename(state.steps.present, id, text));
  return { ...state, steps, naming: null };
};

export interface Loaded {
  state: CanvasState;
  read: BpmnRead | BpmnRefusal;
}

const load = (
  state: CanvasState,
  xml: string,
  { limits, screen }: { limits: BpmnLimits; screen: ScreenSize },
): Loaded => {
  const read: BpmnRead | BpmnRefusal = readBpmn(xml, limits);
  if (!("model" in read)) return { state, read };
  const steps = editHistory.record(state.steps, read.model);
  return { state: fit(calm({ ...state, steps }), screen), read };
};

export const canvasCommands = { undo, redo, zoom, wheelFactor, fit, addLane, startCreate, commitName, load };
