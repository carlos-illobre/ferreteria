// CU-22 step 4: the line shown while connecting. Over an element it may reach, the line it would make (routeFlow,
// or straight for an annotation, as connect draws them); otherwise straight from the source's centre to the pointer.
import type { BpmnModel, Point } from "../shared/types";
import { centreOf } from "./boxGeometry";
import type { Drag } from "./canvasState";
import { elementBox } from "./elementBox";
import { routeAssociation } from "./routeAssociation";
import { routeFlow } from "./routeFlow";

const isNote = (model: BpmnModel, id: string): boolean => model.annotations.some((note) => note.id === id);

export const connectRoute = (model: BpmnModel, drag: Extract<Drag, { kind: "connect" }>): Point[] => {
  const from = elementBox(model, drag.fromId);
  const { target } = drag;
  if (!target) return [centreOf(from), drag.to];
  const to = elementBox(model, target);
  return isNote(model, drag.fromId) || isNote(model, target)
    ? routeAssociation(from, to)
    : routeFlow(from, to);
};
