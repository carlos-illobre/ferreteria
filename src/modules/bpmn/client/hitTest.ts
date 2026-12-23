// What is under a point of the drawing (ADR-0051 §3), the one drawn on top: a node (its shape, with its name) or an
// annotation, then a line within the tolerance, then a lane, then the participant. Events are circles and gateways
// diamonds; reach widens shapes and lines apart (a finger reaches lines further, RNF-06), and a shape hit wins over a
// line hit. null on the empty background.
import { laneBounds } from "../shared/laneBounds";
import type { BpmnModel, BpmnNode, Bounds, NodeKind, Point } from "../shared/types";
import { boxHolds, centreOf } from "./boxGeometry";

const grown = ({ x, y, width, height }: Bounds, by: number): Bounds => ({
  x: x - by,
  y: y - by,
  width: width + 2 * by,
  height: height + 2 * by,
});

// dx, dy: the distance from the centre, as a part of the half width and the half height.
const isInside: Record<NodeKind, (dx: number, dy: number) => boolean> = {
  start: (dx, dy) => Math.hypot(dx, dy) <= 1,
  end: (dx, dy) => Math.hypot(dx, dy) <= 1,
  task: (dx, dy) => dx <= 1 && dy <= 1,
  exclusive: (dx, dy) => dx + dy <= 1,
  parallel: (dx, dy) => dx + dy <= 1,
};

const onShape = ({ kind, bounds, label }: BpmnNode, point: Point, tolerance: number): boolean => {
  if (label && boxHolds(grown(label, tolerance), point)) return true;
  const centre = centreOf(bounds);
  const dx = Math.abs(point.x - centre.x) / (bounds.width / 2 + tolerance);
  const dy = Math.abs(point.y - centre.y) / (bounds.height / 2 + tolerance);
  return isInside[kind](dx, dy);
};

const distanceToSegment = (a: Point, b: Point, point: Point): number => {
  const length = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
  const along = length ? ((point.x - a.x) * (b.x - a.x) + (point.y - a.y) * (b.y - a.y)) / length : 0;
  const t = Math.min(1, Math.max(0, along));
  return Math.hypot(point.x - (a.x + t * (b.x - a.x)), point.y - (a.y + t * (b.y - a.y)));
};

const onLine = (waypoints: Point[], point: Point, tolerance: number): boolean =>
  waypoints.some((a, at) => {
    const b = waypoints[at + 1];
    return b !== undefined && distanceToSegment(a, b, point) <= tolerance;
  });

// How far, in the drawing, a point still reaches a shape and a line.
export interface HitReach {
  shape: number;
  line: number;
}

export const hitTest = (
  model: BpmnModel,
  point: Point,
  reach: HitReach = { shape: 4, line: 4 },
): string | null => {
  // The last drawn is on top: annotations over nodes, associations over flows, each in its order.
  const shapes = [
    ...model.nodes.filter((node) => onShape(node, point, reach.shape)),
    ...model.annotations.filter(({ bounds }) => boxHolds(grown(bounds, reach.shape), point)),
  ].reverse();
  const lines = [...model.flows, ...model.associations]
    .filter(({ waypoints }) => onLine(waypoints, point, reach.line))
    .reverse();
  const lanes = model.participants.flatMap(laneBounds).filter(({ bounds }) => boxHolds(bounds, point));
  const pools = model.participants.filter(({ bounds }) => boxHolds(bounds, point));
  return [...shapes, ...lines, ...lanes, ...pools].at(0)?.id ?? null;
};
