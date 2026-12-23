// RF-PN-04, RF-PN-11: after elements moved by the same distance, the lines that touch them follow. A line whose two
// ends moved moves with them, so its points (also those brought from a file) stay; one with a single end moved is
// drawn again: a sequence flow by routeFlow, without its label's place, an association straight.
import type { Association, BpmnFlow, BpmnModel, Point } from "../shared/types";
import { elementBox } from "./elementBox";
import { mapShared } from "./mapShared";
import { patchModel } from "./patchModel";
import { routeAssociation } from "./routeAssociation";
import { routeFlow } from "./routeFlow";
import { shiftBounds, shiftPoint } from "./shiftGeometry";

interface Moves {
  moved: Set<string>;
  by: Point;
  redrawn?: Set<string>;
}

const followFlow = (model: BpmnModel, flow: BpmnFlow, { moved, by }: Moves): BpmnFlow => {
  const ends = [moved.has(flow.source), moved.has(flow.target)];
  if (ends.every(Boolean)) {
    return {
      ...flow,
      waypoints: flow.waypoints.map((point) => shiftPoint(point, by)),
      label: shiftBounds(flow.label, by),
    };
  }
  if (!ends.some(Boolean)) return flow;
  return {
    ...flow,
    waypoints: routeFlow(elementBox(model, flow.source), elementBox(model, flow.target)),
    label: null,
  };
};

const followAssociation = (
  model: BpmnModel,
  link: Association,
  { moved, by, redrawn }: Moves,
): Association => {
  const ends = [moved.has(link.element), moved.has(link.annotation)];
  if (ends.every(Boolean))
    return { ...link, waypoints: link.waypoints.map((point) => shiftPoint(point, by)) };
  if (!ends.some(Boolean) && !redrawn?.has(link.element)) return link;
  return {
    ...link,
    waypoints: routeAssociation(elementBox(model, link.element), elementBox(model, link.annotation)),
  };
};

// moved: the nodes and annotations that moved, already in their new place in model.
export const reroute = (model: BpmnModel, moved: Set<string>, by: Point): BpmnModel => {
  const flows = mapShared(model.flows, (flow) => followFlow(model, flow, { moved, by }));
  const shifted = new Set(moved);
  const redrawn = new Set<string>();
  flows.forEach((flow, at) => {
    if (flow === model.flows[at]) return;
    if (moved.has(flow.source) && moved.has(flow.target)) shifted.add(flow.id);
    else redrawn.add(flow.id);
  });
  const withFlows = patchModel(model, { flows });
  const moves = { moved: shifted, by, redrawn };
  return patchModel(withFlows, {
    associations: mapShared(model.associations, (link) => followAssociation(withFlows, link, moves)),
  });
};
