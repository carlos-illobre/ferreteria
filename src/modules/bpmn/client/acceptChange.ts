// RF-PN-05, RF-PN-13: a change becomes one more step to undo. One that adds something is checked first with checkModel
// and the host's limits, since the editor's rules do not count elements: past the limit nothing changes and the
// refusal goes to the host, which says it in its words. selected: what is chosen after the change.
import { checkModel } from "../shared/checkModel";
import type { BpmnLimits, BpmnModel, BpmnRefusal } from "../shared/types";
import type { CanvasState } from "./canvasState";
import { editHistory } from "./editHistory";

export interface Accepted {
  state: CanvasState;
  refusal: BpmnRefusal | null;
}

interface Change {
  model: BpmnModel;
  selected: string[];
  adds: boolean;
}

export const acceptChange = (state: CanvasState, change: Change, limits: BpmnLimits): Accepted => {
  const refusal = change.adds ? checkModel(change.model, limits) : null;
  if (refusal) return { state, refusal };
  const steps = editHistory.record(state.steps, change.model);
  return { state: { ...state, steps, selected: change.selected }, refusal: null };
};
