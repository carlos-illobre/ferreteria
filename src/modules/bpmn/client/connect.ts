// RF-PN-05, CU-22 step 4: joins two elements, if canConnect allows it: a sequence flow drawn by routeFlow, or an
// association drawn straight, from the element to its annotation. null when the standard does not allow it.
import type { BpmnModel, Bounds } from "../shared/types";
import { canConnect } from "./canConnect";
import type { EditorChange } from "./editorChange";
import { elementBox } from "./elementBox";
import { freshId } from "./freshId";
import { routeAssociation } from "./routeAssociation";
import { routeFlow } from "./routeFlow";

export const connect = (model: BpmnModel, fromId: string, toId: string): EditorChange | null => {
  if (!canConnect(model, fromId, toId)) return null;
  const box = (id: string): Bounds => elementBox(model, id);
  const isFromNote = model.annotations.some(({ id }) => id === fromId);
  if (isFromNote || model.annotations.some(({ id }) => id === toId)) {
    const [annotation, element] = isFromNote ? [fromId, toId] : [toId, fromId];
    const id = freshId(model)("Association");
    const waypoints = routeAssociation(box(element), box(annotation));
    return {
      model: { ...model, associations: [...model.associations, { id, annotation, element, waypoints }] },
      id,
    };
  }
  const id = freshId(model)("Flow");
  const flow = {
    id,
    source: fromId,
    target: toId,
    name: "",
    waypoints: routeFlow(box(fromId), box(toId)),
    label: null,
  };
  return { model: { ...model, flows: [...model.flows, flow] }, id };
};
