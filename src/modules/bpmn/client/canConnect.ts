// CU-22 («Una conexión que la norma no permite»): whether connect would join two elements, so the editor marks only
// what may be reached. A sequence flow between two nodes or an association between an annotation and a node or a
// flow, as connectionRules allows; never an element with itself, nor a second line between the same two.
import { type Connection, type ConnectionEnd, connectionRules } from "../shared/connectionRules";
import type { BpmnModel } from "../shared/types";

const endsOf = (model: BpmnModel): Map<string, ConnectionEnd> =>
  new Map<string, ConnectionEnd>([
    ...model.nodes.map(({ id, kind }): [string, ConnectionEnd] => [id, kind]),
    ...model.flows.map(({ id }): [string, ConnectionEnd] => [id, "flow"]),
    ...model.annotations.map(({ id }): [string, ConnectionEnd] => [id, "annotation"]),
  ]);

const connectionOf = (from: ConnectionEnd, to: ConnectionEnd): Connection =>
  from === "annotation" || to === "annotation" ? "association" : "sequence";

const isJoined = (model: BpmnModel, a: string, b: string): boolean =>
  model.flows.some(({ source, target }) => source === a && target === b) ||
  model.associations.some(({ annotation, element }) =>
    [annotation, element].every((end) => end === a || end === b),
  );

export const canConnect = (model: BpmnModel, fromId: string, toId: string): boolean => {
  const ends = endsOf(model);
  const from = ends.get(fromId);
  const to = ends.get(toId);
  const isNew = fromId !== toId && !isJoined(model, fromId, toId);
  return from !== undefined && to !== undefined && isNew && connectionRules(connectionOf(from, to), from, to);
};
