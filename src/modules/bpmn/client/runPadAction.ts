// RF-PN-05, CU-22 steps 3 and 4: what a button beside the chosen element does. The next element is added already
// connected and chosen (appendNext), checked against the limits; changing the kind and deleting are one step each;
// the name opens its text box; connecting starts a line from the chosen element at the pointer.
import type { BpmnLimits, NodeKind, Point } from "../shared/types";
import { type Accepted, acceptChange } from "./acceptChange";
import { appendNext } from "./appendNext";
import type { CanvasState } from "./canvasState";
import { changeKind } from "./changeKind";
import { otherKind, type PadAction } from "./padActions";
import { removeElements } from "./removeElements";

interface PadPress {
  action: PadAction;
  at: Point;
  limits: BpmnLimits;
}

const unchanged = (state: CanvasState): Accepted => ({ state, refusal: null });

type Run = (state: CanvasState, id: string, press: PadPress) => Accepted;

const append =
  (kind: NodeKind): Run =>
  (state, id, { limits }) => {
    const added = appendNext(state.steps.present, id, kind);
    if (!added) return unchanged(state);
    return acceptChange(state, { model: added.model, selected: [added.id], adds: true }, limits);
  };

const toggleKind: Run = (state, id, { limits }) => {
  const model = state.steps.present;
  const kind = model.nodes.find((each) => each.id === id)?.kind;
  const other = kind && otherKind[kind];
  const changed = other && changeKind(model, id, other);
  return changed
    ? acceptChange(state, { model: changed, selected: [id], adds: false }, limits)
    : unchanged(state);
};

const runs: Record<PadAction, Run> = {
  task: append("task"),
  exclusive: append("exclusive"),
  end: append("end"),
  changeKind: toggleKind,
  rename: (state, id) => unchanged({ ...state, naming: id }),
  connect: (state, id, { at }) =>
    unchanged({ ...state, drag: { kind: "connect", fromId: id, to: at, target: null } }),
  remove: (state, _id, { limits }) =>
    acceptChange(
      state,
      { model: removeElements(state.steps.present, state.selected), selected: [], adds: false },
      limits,
    ),
};

export const runPadAction = (state: CanvasState, press: PadPress): Accepted => {
  const [id] = state.selected;
  return id === undefined ? unchanged(state) : runs[press.action](state, id, press);
};
