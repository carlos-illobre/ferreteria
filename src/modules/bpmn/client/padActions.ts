// RF-PN-05, RF-PN-16, CU-22 steps 3 and 4: the buttons beside what is chosen, only those that do something there.
// A node goes on to a task, an exclusive gateway or an end event (as connectionRules allows), connects, changes to
// its similar kind (changeKind), gets its name and is deleted; an annotation connects, gets its text and is deleted;
// a sequence flow, a lane and the participant get their name and are deleted; an association is deleted. With
// several chosen, only deleting.
import { connectionRules } from "../shared/connectionRules";
import type { BpmnModel, NodeKind } from "../shared/types";
import { changeKind } from "./changeKind";

export type PadAction = "task" | "exclusive" | "end" | "connect" | "changeKind" | "rename" | "remove";

const nextKinds = ["task", "exclusive", "end"] as const;

// The similar kind a node changes to.
export const otherKind: Record<NodeKind, NodeKind | null> = {
  start: "end",
  end: "start",
  exclusive: "parallel",
  parallel: "exclusive",
  task: null,
};

const nodeActions = (model: BpmnModel, id: string, kind: NodeKind): PadAction[] => {
  const other = otherKind[kind];
  return [
    ...nextKinds.filter((next) => connectionRules("sequence", kind, next)),
    "connect",
    ...(other && changeKind(model, id, other) ? (["changeKind"] as const) : []),
    "rename",
    "remove",
  ];
};

const isNamed = (model: BpmnModel, id: string): boolean =>
  model.flows.some((flow) => flow.id === id) ||
  model.participants.some((pool) => pool.id === id || pool.lanes.some((lane) => lane.id === id));

const oneActions = (model: BpmnModel, id: string): PadAction[] => {
  const node = model.nodes.find((each) => each.id === id);
  if (node) return nodeActions(model, id, node.kind);
  if (model.annotations.some((note) => note.id === id)) return ["connect", "rename", "remove"];
  return isNamed(model, id) ? ["rename", "remove"] : ["remove"];
};

export const padActions = (model: BpmnModel, selected: string[]): PadAction[] => {
  const [id] = selected;
  if (id === undefined) return [];
  return selected.length > 1 ? ["remove"] : oneActions(model, id);
};
