// RF-PN-05, CU-22 step 4: the pointer let go. A move or a resize that showed a change records it; connecting onto an
// element it may reach joins them (connect), checked against the limits, and keeps the source chosen; a pan just ends.
import type { BpmnLimits } from "../shared/types";
import { type Accepted, acceptChange } from "./acceptChange";
import type { CanvasState, Drag } from "./canvasState";
import { connect } from "./connect";

const joined = (
  state: CanvasState,
  drag: Extract<Drag, { kind: "connect" }>,
  limits: BpmnLimits,
): Accepted => {
  const change = drag.target ? connect(state.steps.present, drag.fromId, drag.target) : null;
  if (!change) return { state, refusal: null };
  return acceptChange(state, { model: change.model, selected: [drag.fromId], adds: true }, limits);
};

const previewOf = (drag: Drag | null) => (drag && "preview" in drag ? drag.preview : null);

export const releasePointer = (state: CanvasState, limits: BpmnLimits): Accepted => {
  const { drag } = state;
  const ended = { ...state, drag: null };
  if (drag?.kind === "connect") return joined(ended, drag, limits);
  const preview = previewOf(drag);
  if (!preview) return { state: ended, refusal: null };
  return acceptChange(ended, { model: preview, selected: state.selected, adds: false }, limits);
};
