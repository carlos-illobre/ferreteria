// RF-PN-05: deletes the chosen elements, with the lines that lose an end: the sequence flows of a deleted node and
// the associations of a deleted node, flow or annotation. A chosen lane is taken out as laneOps does; the chosen
// participant goes with its lanes, and its nodes stay where they are.
import type { BpmnModel } from "../shared/types";
import { keepShared } from "./keepShared";
import { laneOps } from "./laneOps";
import { patchModel } from "./patchModel";

const withoutLanes = (model: BpmnModel, gone: Set<string>): BpmnModel => {
  const lanes = model.participants.flatMap((pool) => pool.lanes.filter(({ id }) => gone.has(id)));
  return lanes.reduce((next, { id }) => laneOps.remove(next, id), model);
};

export const removeElements = (model: BpmnModel, ids: string[]): BpmnModel => {
  const gone = new Set(ids);
  const kept = withoutLanes(model, gone);
  const nodes = keepShared(kept.nodes, ({ id }) => !gone.has(id));
  const nodeIds = new Set(nodes.map(({ id }) => id));
  const flows = keepShared(
    kept.flows,
    ({ id, source, target }) => !gone.has(id) && nodeIds.has(source) && nodeIds.has(target),
  );
  const annotations = keepShared(kept.annotations, ({ id }) => !gone.has(id));
  const ends = new Set([...nodeIds, ...flows.map(({ id }) => id)]);
  const noteIds = new Set(annotations.map(({ id }) => id));
  return patchModel(kept, {
    nodes,
    flows,
    participants: keepShared(kept.participants, ({ id }) => !gone.has(id)),
    annotations,
    associations: keepShared(
      kept.associations,
      ({ id, annotation, element }) => !gone.has(id) && noteIds.has(annotation) && ends.has(element),
    ),
  });
};
