// The box an association joins (ADR-0051 §3), for an id of the model: a node's or an annotation's, or a point in
// the middle of a sequence flow (which has two points at least), as a box without size.
import type { BpmnFlow, BpmnModel, Bounds, Point } from "../shared/types";

const middleOf = (points: Point[]): Bounds => {
  const at = Math.floor((points.length - 1) / 2);
  const [a, b] = points.slice(at, at + 2) as [Point, Point];
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, width: 0, height: 0 };
};

export const elementBox = (model: BpmnModel, id: string): Bounds => {
  const shape = [...model.nodes, ...model.annotations].find((each) => each.id === id);
  return shape ? shape.bounds : middleOf((model.flows.find((each) => each.id === id) as BpmnFlow).waypoints);
};
