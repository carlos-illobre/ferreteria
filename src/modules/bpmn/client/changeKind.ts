// RF-PN-05: changes a node into a similar kind, keeping its size, name and lines: a start event into an end event and
// back, an exclusive gateway into a parallel one and back. null when the kinds are not alike or a line of the node
// would break the standard (an end event with a flow leaving it, CU-22).
import { connectionRules } from "../shared/connectionRules";
import type { BpmnModel, NodeKind } from "../shared/types";
import { mapShared } from "./mapShared";

const families: NodeKind[][] = [
  ["start", "end"],
  ["exclusive", "parallel"],
];

const areAlike = (a: NodeKind, b: NodeKind): boolean =>
  a !== b && families.some((family) => family.includes(a) && family.includes(b));

export const changeKind = (model: BpmnModel, id: string, kind: NodeKind): BpmnModel | null => {
  const node = model.nodes.find((each) => each.id === id);
  if (!node || !areAlike(node.kind, kind)) return null;
  // Both ends of every flow are nodes (checkModel).
  const kinds = new Map(
    model.nodes.map((each): [string, NodeKind] => [each.id, each === node ? kind : each.kind]),
  );
  const keepsFlows = model.flows.every(
    ({ source, target }) =>
      ![source, target].includes(id) ||
      connectionRules("sequence", kinds.get(source) as NodeKind, kinds.get(target) as NodeKind),
  );
  if (!keepsFlows) return null;
  return { ...model, nodes: mapShared(model.nodes, (each) => (each === node ? { ...node, kind } : each)) };
};
