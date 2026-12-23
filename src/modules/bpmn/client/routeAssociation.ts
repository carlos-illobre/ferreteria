// An association is a straight line (ADR-0051 §3): between the middles of the two sides, one of each box, that are
// closest to each other.
import type { Bounds, Point } from "../shared/types";

const middles = ({ x, y, width, height }: Bounds): Point[] => [
  { x: x + width, y: y + height / 2 },
  { x, y: y + height / 2 },
  { x: x + width / 2, y: y + height },
  { x: x + width / 2, y },
];

type Line = [Point, Point];

const distance = ([a, b]: Line): number => Math.hypot(b.x - a.x, b.y - a.y);

export const routeAssociation = (element: Bounds, annotation: Bounds): Point[] =>
  middles(element)
    .flatMap((a) => middles(annotation).map((b): Line => [a, b]))
    .reduce((best, line) => (distance(line) < distance(best) ? line : best));
