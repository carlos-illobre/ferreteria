// Every id of a model, one per element: nodes, flows, participants and their lanes, annotations and associations.
// Their count is the diagram's number of elements (RF-PN-13).
import type { BpmnModel } from "./types";

export const modelIds = (model: BpmnModel): string[] => [
  ...model.nodes.map(({ id }) => id),
  ...model.flows.map(({ id }) => id),
  ...model.participants.flatMap(({ id, lanes }) => [id, ...lanes.map((lane) => lane.id)]),
  ...model.annotations.map(({ id }) => id),
  ...model.associations.map(({ id }) => id),
];
