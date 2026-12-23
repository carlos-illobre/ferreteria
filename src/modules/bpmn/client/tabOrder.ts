// RF-PN-18 (ADR-0051 §3): the order Tab walks the drawing in. First the process from its start events, breadth first:
// what a node reaches comes after all the nodes as near the starts as it, a branch's targets from the top down, and
// each node once however the flows go back. Then the nodes no start reaches, walked the same way from the leftmost.
// Then the flows (in the order of their source and target), the notes and their links, the participant and its lanes.
import type { BpmnModel, BpmnNode, Bounds } from "../shared/types";

// Roots from the left, as a process reads; a branch's targets from the top down.
const leftFirst = (a: { bounds: Bounds }, b: { bounds: Bounds }): number =>
  a.bounds.x - b.bounds.x || a.bounds.y - b.bounds.y;
const topFirst = (a: { bounds: Bounds }, b: { bounds: Bounds }): number =>
  a.bounds.y - b.bounds.y || a.bounds.x - b.bounds.x;

const targetsOf = (model: BpmnModel): Map<string, BpmnNode[]> => {
  const nodes = new Map(model.nodes.map((node) => [node.id, node]));
  const targets = new Map<string, BpmnNode[]>();
  for (const { source, target } of model.flows) {
    targets.set(source, [...(targets.get(source) ?? []), nodes.get(target) as BpmnNode]);
  }
  for (const list of targets.values()) list.sort(topFirst);
  return targets;
};

const nodeOrder = (model: BpmnModel): string[] => {
  const targets = targetsOf(model);
  const order: string[] = [];
  const seen = new Set<string>();
  const walk = (roots: BpmnNode[]): void => {
    const queue = roots.filter(({ id }) => !seen.has(id));
    for (const { id } of queue) seen.add(id);
    for (let at = 0; at < queue.length; at += 1) {
      const { id } = queue[at] as BpmnNode;
      order.push(id);
      const next = (targets.get(id) ?? []).filter((node) => !seen.has(node.id));
      for (const node of next) seen.add(node.id);
      queue.push(...next);
    }
  };
  const byPlace = [...model.nodes].sort(leftFirst);
  walk(byPlace.filter(({ kind }) => kind === "start"));
  for (const node of byPlace) walk([node]);
  return order;
};

export const tabOrder = (model: BpmnModel): string[] => {
  const nodes = nodeOrder(model);
  const place = new Map(nodes.map((id, at) => [id, at]));
  const at = (id: string): number => place.get(id) as number;
  const flows = [...model.flows].sort((a, b) => at(a.source) - at(b.source) || at(a.target) - at(b.target));
  const notes = [...model.annotations].sort(leftFirst).map(({ id }) => id);
  const links = [...model.associations].sort(
    (a, b) => notes.indexOf(a.annotation) - notes.indexOf(b.annotation),
  );
  const pools = model.participants.flatMap((pool) => [pool.id, ...pool.lanes.map(({ id }) => id)]);
  return [...nodes, ...flows.map(({ id }) => id), ...notes, ...links.map(({ id }) => id), ...pools];
};
