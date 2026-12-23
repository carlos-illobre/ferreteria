// RF-PN-05, CU-22 step 3: adds the next element of the one chosen, already connected: to its right, at its height,
// or the nearest free place below or above it, so it covers no other node nor annotation. null when the chosen one
// cannot go on to that kind (an end event, CU-22).
import { connectionRules } from "../shared/connectionRules";
import type { BpmnModel, BpmnNode, Bounds, NodeKind } from "../shared/types";
import type { EditorChange } from "./editorChange";
import { fitParticipant } from "./fitParticipant";
import { freshId, idPrefixes } from "./freshId";
import { routeFlow } from "./routeFlow";
import { shapeSizes } from "./shapeSizes";

const gap = 50;
const clearance = 10;

const overlaps = (a: Bounds, b: Bounds): boolean =>
  a.x < b.x + b.width + clearance &&
  b.x < a.x + a.width + clearance &&
  a.y < b.y + b.height + clearance &&
  b.y < a.y + a.height + clearance;

// The first free row in 0, +1, −1, +2, −2… steps of the new shape's height and the gap.
const freeBox = (model: BpmnModel, wanted: Bounds): Bounds => {
  const taken = [...model.nodes, ...model.annotations].map(({ bounds }) => bounds);
  for (let step = 0; ; step += 1) {
    const row = step % 2 ? (step + 1) / 2 : -step / 2;
    const box = { ...wanted, y: wanted.y + row * (wanted.height + gap) };
    if (!taken.some((other) => overlaps(box, other))) return box;
  }
};

export const appendNext = (model: BpmnModel, fromId: string, kind: NodeKind): EditorChange | null => {
  const from = model.nodes.find(({ id }) => id === fromId);
  if (!from || !connectionRules("sequence", from.kind, kind)) return null;
  const { width, height } = shapeSizes[kind];
  const { bounds } = from;
  const wanted = {
    x: bounds.x + bounds.width + gap,
    y: bounds.y + (bounds.height - height) / 2,
    width,
    height,
  };
  const ids = freshId(model);
  const node: BpmnNode = {
    id: ids(idPrefixes[kind]),
    kind,
    name: "",
    bounds: freeBox(model, wanted),
    label: null,
  };
  const flow = {
    id: ids("Flow"),
    source: from.id,
    target: node.id,
    name: "",
    waypoints: routeFlow(bounds, node.bounds),
    label: null,
  };
  return {
    model: fitParticipant({ ...model, nodes: [...model.nodes, node], flows: [...model.flows, flow] }),
    id: node.id,
  };
};
