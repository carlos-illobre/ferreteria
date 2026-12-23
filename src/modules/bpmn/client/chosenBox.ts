// Where the chosen element is, in the drawing (ADR-0051 §3), for the buttons beside it and its text box: a node's or an
// annotation's box, a lane's or the participant's box, or a sequence flow's name place (its label, or a box around
// its middle). An association has no name, so only its middle. null for an id that is not in the model.
import { laneBounds } from "../shared/laneBounds";
import type { BpmnModel, Bounds, Point } from "../shared/types";
import { flowMiddle } from "./flowMiddle";

const flowNameWidth = 120;
const flowNameHeight = 28;

const around = ({ x, y }: Point): Bounds => ({
  x: x - flowNameWidth / 2,
  y: y - flowNameHeight,
  width: flowNameWidth,
  height: flowNameHeight,
});

const lineBox = (model: BpmnModel, id: string): Bounds | undefined => {
  const flow = model.flows.find((each) => each.id === id);
  if (flow) return flow.label ?? around(flowMiddle(flow.waypoints));
  const link = model.associations.find((each) => each.id === id);
  return link && { ...flowMiddle(link.waypoints), width: 0, height: 0 };
};

export const chosenBox = (model: BpmnModel, id: string): Bounds | null => {
  const boxes = [
    ...model.nodes,
    ...model.annotations,
    ...model.participants,
    ...model.participants.flatMap(laneBounds),
  ];
  return boxes.find((each) => each.id === id)?.bounds ?? lineBox(model, id) ?? null;
};
