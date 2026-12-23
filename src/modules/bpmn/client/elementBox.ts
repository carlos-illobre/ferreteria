// The box an association joins (ADR-0051 §3), for an id of the model: a node's or an annotation's, or a point in
// the middle of a sequence flow (which has two points at least), as a box without size.
import type { BpmnFlow, BpmnModel, Bounds } from "../shared/types";
import { flowMiddle } from "./flowMiddle";

export const elementBox = (model: BpmnModel, id: string): Bounds => {
  const shape = [...model.nodes, ...model.annotations].find((each) => each.id === id);
  return shape
    ? shape.bounds
    : {
        ...flowMiddle((model.flows.find((each) => each.id === id) as BpmnFlow).waypoints),
        width: 0,
        height: 0,
      };
};
