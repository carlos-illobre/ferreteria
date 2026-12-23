// Replaces each id of a model read from a file that the module cannot keep (isValidId) with a new one, «Element_1»
// on, and every reference to it (ADR-0051 §2).
import { isValidId } from "./isValidId";
import { modelIds } from "./modelIds";
import type { BpmnModel } from "./types";

const renames = (ids: string[]): Map<string, string> => {
  const used = new Set(ids);
  const renamed = new Map<string, string>();
  let next = 1;
  for (const id of ids.filter((each) => !isValidId(each))) {
    while (used.has(`Element_${next}`)) next += 1;
    renamed.set(id, `Element_${next}`);
    used.add(`Element_${next}`);
  }
  return renamed;
};

export const withValidIds = (model: BpmnModel): BpmnModel => {
  const renamed = renames(modelIds(model));
  const to = (id: string): string => renamed.get(id) ?? id;
  return {
    nodes: model.nodes.map((node) => ({ ...node, id: to(node.id) })),
    flows: model.flows.map((flow) => ({
      ...flow,
      id: to(flow.id),
      source: to(flow.source),
      target: to(flow.target),
    })),
    participants: model.participants.map((participant) => ({
      ...participant,
      id: to(participant.id),
      lanes: participant.lanes.map((lane) => ({ ...lane, id: to(lane.id) })),
    })),
    annotations: model.annotations.map((annotation) => ({ ...annotation, id: to(annotation.id) })),
    associations: model.associations.map((association) => ({
      ...association,
      id: to(association.id),
      annotation: to(association.annotation),
      element: to(association.element),
    })),
  };
};
