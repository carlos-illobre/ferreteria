// RF-PN-05, CU-22 step 4: moves the chosen nodes and annotations by a distance, their names with them; a chosen
// participant moves with everything inside it. The lines that touch them follow (reroute), and the participant grows
// if a node leaves it. A node then belongs to the lane holding its new centre.
import { boxHolds, centreOf } from "./boxGeometry";
import type { BpmnModel, Bounds, Point } from "../shared/types";
import { fitParticipant } from "./fitParticipant";
import { mapShared } from "./mapShared";
import { patchModel } from "./patchModel";
import { reroute } from "./reroute";
import { shiftBounds } from "./shiftGeometry";

// The chosen nodes and annotations, and those a chosen participant holds.
const movedIds = (model: BpmnModel, ids: string[]): Set<string> => {
  const chosen = new Set(ids);
  const pools = model.participants.filter(({ id }) => chosen.has(id));
  const shapes = [...model.nodes, ...model.annotations];
  return new Set(
    shapes
      .filter(
        (shape) =>
          chosen.has(shape.id) || pools.some(({ bounds }) => boxHolds(bounds, centreOf(shape.bounds))),
      )
      .map(({ id }) => id),
  );
};

const shiftShape = <T extends { bounds: Bounds }>(shape: T, by: Point): T => ({
  ...shape,
  bounds: shiftBounds(shape.bounds, by),
});

export const moveElements = (model: BpmnModel, ids: string[], by: Point): BpmnModel => {
  if (!by.x && !by.y) return model;
  const moved = movedIds(model, ids);
  const next = patchModel(model, {
    nodes: mapShared(model.nodes, (node) =>
      moved.has(node.id) ? { ...shiftShape(node, by), label: shiftBounds(node.label, by) } : node,
    ),
    annotations: mapShared(model.annotations, (note) => (moved.has(note.id) ? shiftShape(note, by) : note)),
    participants: mapShared(model.participants, (pool) =>
      ids.includes(pool.id) ? shiftShape(pool, by) : pool,
    ),
  });
  return fitParticipant(reroute(next, moved, by));
};
