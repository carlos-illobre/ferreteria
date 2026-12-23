// RF-PN-05, RF-PN-16: what the editor shows over the chosen element, in the drawing's place: its text box while its
// name is written (with the text it starts from), or its buttons (padActions) and, for a lane, its resize handle.
// Nothing during a drag, nor with nothing chosen.
import { laneBounds } from "../shared/laneBounds";
import type { BpmnModel, Bounds } from "../shared/types";
import type { CanvasState } from "./canvasState";
import { chosenBox } from "./chosenBox";
import { nameText } from "./nameText";
import { type PadAction, padActions } from "./padActions";

export type ChosenTools =
  | { kind: "name"; id: string; box: Bounds; text: string }
  | { kind: "pad"; id: string; box: Bounds; actions: PadAction[]; lane: Bounds | null };

const nameTool = (model: BpmnModel, id: string): ChosenTools | null => {
  const box = chosenBox(model, id);
  const text = nameText(model, id);
  return box && text !== null ? { kind: "name", id, box, text } : null;
};

const padTool = (model: BpmnModel, selected: string[]): ChosenTools | null => {
  const id = selected[0] ?? "";
  const box = chosenBox(model, id);
  if (!box) return null;
  const lane = model.participants.flatMap(laneBounds).find((each) => each.id === id)?.bounds ?? null;
  return { kind: "pad", id, box, actions: padActions(model, selected), lane };
};

export const chosenTools = (
  model: BpmnModel,
  { drag, naming, selected }: CanvasState,
): ChosenTools | null => {
  if (drag) return null;
  return naming ? nameTool(model, naming) : padTool(model, selected);
};
