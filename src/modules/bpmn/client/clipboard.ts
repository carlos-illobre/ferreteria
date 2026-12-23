// RF-PN-05, «copiarlos y pegarlos» (ADR-0051 §3): copying keeps the chosen nodes and annotations, the sequence flows
// between two chosen nodes and the associations between a chosen annotation and something copied. Pasting adds them
// 20 px right and down of the copy, with new ids, and gives the clip for the next paste 20 px further.
import type { BpmnModel, Point } from "../shared/types";
import { fitParticipant } from "./fitParticipant";
import { freshId, idPrefixes } from "./freshId";
import { shiftBounds, shiftPoint } from "./shiftGeometry";

export type Clip = Omit<BpmnModel, "participants">;

export interface Pasted {
  model: BpmnModel;
  ids: string[];
  clip: Clip;
}

const offset: Point = { x: 20, y: 20 };

const copy = (model: BpmnModel, ids: string[]): Clip => {
  const chosen = new Set(ids);
  const nodes = model.nodes.filter(({ id }) => chosen.has(id));
  const nodeIds = new Set(nodes.map(({ id }) => id));
  const flows = model.flows.filter(({ source, target }) => nodeIds.has(source) && nodeIds.has(target));
  const annotations = model.annotations.filter(({ id }) => chosen.has(id));
  const copied = new Set([...nodeIds, ...flows.map(({ id }) => id), ...annotations.map(({ id }) => id)]);
  const associations = model.associations.filter(
    ({ annotation, element }) => chosen.has(annotation) && copied.has(element),
  );
  return { nodes, flows, annotations, associations };
};

const shifted = (clip: Clip): Clip => ({
  nodes: clip.nodes.map((node) => ({
    ...node,
    bounds: shiftBounds(node.bounds, offset),
    label: shiftBounds(node.label, offset),
  })),
  flows: clip.flows.map((flow) => ({
    ...flow,
    waypoints: flow.waypoints.map((point) => shiftPoint(point, offset)),
    label: shiftBounds(flow.label, offset),
  })),
  annotations: clip.annotations.map((note) => ({ ...note, bounds: shiftBounds(note.bounds, offset) })),
  associations: clip.associations.map((link) => ({
    ...link,
    waypoints: link.waypoints.map((point) => shiftPoint(point, offset)),
  })),
});

// The clip with new ids for the model, every reference following its element.
const renamed = (model: BpmnModel, clip: Clip): Clip => {
  const ids = freshId(model);
  const to = new Map<string, string>([
    ...clip.nodes.map(({ id, kind }): [string, string] => [id, ids(idPrefixes[kind])]),
    ...clip.flows.map(({ id }): [string, string] => [id, ids("Flow")]),
    ...clip.annotations.map(({ id }): [string, string] => [id, ids(idPrefixes.annotation)]),
    ...clip.associations.map(({ id }): [string, string] => [id, ids("Association")]),
  ]);
  const of = (id: string): string => to.get(id) as string;
  return {
    nodes: clip.nodes.map((node) => ({ ...node, id: of(node.id) })),
    flows: clip.flows.map((flow) => ({
      ...flow,
      id: of(flow.id),
      source: of(flow.source),
      target: of(flow.target),
    })),
    annotations: clip.annotations.map((note) => ({ ...note, id: of(note.id) })),
    associations: clip.associations.map((link) => ({
      ...link,
      id: of(link.id),
      annotation: of(link.annotation),
      element: of(link.element),
    })),
  };
};

const paste = (model: BpmnModel, clip: Clip): Pasted => {
  const moved = shifted(clip);
  const added = renamed(model, moved);
  const next = fitParticipant({
    ...model,
    nodes: [...model.nodes, ...added.nodes],
    flows: [...model.flows, ...added.flows],
    annotations: [...model.annotations, ...added.annotations],
    associations: [...model.associations, ...added.associations],
  });
  const ids = [...added.nodes, ...added.annotations].map(({ id }) => id);
  return { model: next, ids, clip: moved };
};

export const clipboard = { copy, paste };
