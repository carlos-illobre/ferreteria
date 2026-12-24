// CU-22: how the invented diagrams are drawn (ADR-0046): each element by its centre, with the standard's sizes, the
// name of an event or a gateway under it, and the flows routed at right angles as the editor routes them.
import { routeAssociation } from "@modules/bpmn/client/routeAssociation";
import { routeFlow } from "@modules/bpmn/client/routeFlow";
import { shapeSizes } from "@modules/bpmn/client/shapeSizes";
import type { BpmnFlow, BpmnModel, BpmnNode, NodeKind, Participant } from "@modules/bpmn/shared/types";

type Centre = [number, number];

export const node = (id: string, kind: NodeKind, [name, x, y]: [string, ...Centre]): BpmnNode => {
  const { width, height } = shapeSizes[kind];
  const bounds = { x: x - width / 2, y: y - height / 2, width, height };
  // An event's name goes under it; a gateway's, above on its left, clear of the flows that leave it.
  const isGateway = kind === "exclusive" || kind === "parallel";
  const below = { x: x - 50, y: bounds.y + height + 6, width: 100, height: 28 };
  const label =
    kind === "task" ? null : isGateway ? { x: x - 100, y: bounds.y - 22, width: 80, height: 28 } : below;
  return { id, kind, name, bounds, label };
};

export const flow = (nodes: BpmnNode[], [source, target, name = ""]: [string, string, string?]): BpmnFlow => {
  const from = nodes.find(({ id }) => id === source);
  const to = nodes.find(({ id }) => id === target);
  if (!from || !to) throw new Error(`mock flow ${source} → ${target}`);
  return {
    id: `Flow_${source}_${target}`,
    source,
    target,
    name,
    waypoints: routeFlow(from.bounds, to.bounds),
    label: null,
  };
};

export interface MockDrawing {
  nodes: BpmnNode[];
  flows: [string, string, string?][];
  participant?: Participant;
  note?: { id: string; text: string; centre: Centre; width: number; on: string };
}

const noteOf = (
  nodes: BpmnNode[],
  note: NonNullable<MockDrawing["note"]>,
): Pick<BpmnModel, "annotations" | "associations"> => {
  const [x, y] = note.centre;
  const bounds = { x: x - note.width / 2, y: y - 25, width: note.width, height: 50 };
  const on = nodes.find(({ id }) => id === note.on)?.bounds ?? bounds;
  return {
    annotations: [{ id: note.id, text: note.text, bounds }],
    associations: [
      {
        id: `Association_${note.id}`,
        annotation: note.id,
        element: note.on,
        waypoints: routeAssociation(on, bounds),
      },
    ],
  };
};

export const mockModel = ({ nodes, flows, participant, note }: MockDrawing): BpmnModel => ({
  nodes,
  flows: flows.map((one) => flow(nodes, one)),
  participants: participant ? [participant] : [],
  ...(note ? noteOf(nodes, note) : { annotations: [], associations: [] }),
});

// An earlier version: the same drawing without its last steps (what was added since).
export const earlierModel = (model: BpmnModel, steps: number): BpmnModel => {
  const kept = model.nodes.slice(0, Math.max(2, model.nodes.length - steps));
  const ids = new Set(kept.map(({ id }) => id));
  return {
    ...model,
    nodes: kept,
    flows: model.flows.filter(({ source, target }) => ids.has(source) && ids.has(target)),
    annotations: [],
    associations: [],
  };
};
