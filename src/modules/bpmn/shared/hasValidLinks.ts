// How a model's elements hold together (ADR-0051 §3 and §6, CU-22): each flow joins two other nodes as the rules
// allow, each association an annotation with a node or a flow, both drawn with two points at least; inside a
// participant, every node's centre lies in it and, if it has lanes, in one of them.
import { connectionRules, type ConnectionEnd } from "./connectionRules";
import { holdsCentre } from "./holdsCentre";
import { laneBounds } from "./laneBounds";
import type { BpmnModel, Participant } from "./types";

const endsOf = (model: BpmnModel): Map<string, ConnectionEnd> =>
  new Map<string, ConnectionEnd>([
    ...model.nodes.map(({ id, kind }): [string, ConnectionEnd] => [id, kind]),
    ...model.flows.map(({ id }): [string, ConnectionEnd] => [id, "flow"]),
    ...model.annotations.map(({ id }): [string, ConnectionEnd] => [id, "annotation"]),
  ]);

const flowsHold = (model: BpmnModel, ends: Map<string, ConnectionEnd>): boolean =>
  model.flows.every(({ source, target, waypoints }) => {
    const from = ends.get(source);
    const to = ends.get(target);
    const joins = from !== undefined && to !== undefined && source !== target;
    return joins && waypoints.length >= 2 && connectionRules("sequence", from, to);
  });

const associationsHold = (model: BpmnModel, ends: Map<string, ConnectionEnd>): boolean =>
  model.associations.every(({ annotation, element, waypoints }) => {
    const from = ends.get(element);
    const isAnnotation = ends.get(annotation) === "annotation";
    return (
      isAnnotation &&
      from !== undefined &&
      waypoints.length >= 2 &&
      connectionRules("association", from, "annotation")
    );
  });

const nodesInside = (model: BpmnModel, participant: Participant): boolean => {
  const places = participant.lanes.length
    ? laneBounds(participant).map(({ bounds }) => bounds)
    : [participant.bounds];
  return model.nodes.every((node) => places.some((place) => holdsCentre(place, node)));
};

export const hasValidLinks = (model: BpmnModel): boolean => {
  const ends = endsOf(model);
  return (
    flowsHold(model, ends) &&
    associationsHold(model, ends) &&
    model.participants.every((participant) => nodesInside(model, participant))
  );
};
