// The text an element's text box starts with (RF-PN-05): a node's, a flow's, a lane's or the participant's name, or
// an annotation's text. null for what has no name (an association).
import type { BpmnModel } from "../shared/types";

export const nameText = (model: BpmnModel, id: string): string | null => {
  const named = [
    ...model.nodes,
    ...model.flows,
    ...model.participants,
    ...model.participants.flatMap((p) => p.lanes),
  ];
  const found = named.find((each) => each.id === id);
  if (found) return found.name;
  return model.annotations.find((note) => note.id === id)?.text ?? null;
};
