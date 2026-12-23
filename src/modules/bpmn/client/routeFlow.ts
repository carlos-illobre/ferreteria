// RF-PN-04: a sequence flow runs at right angles between two boxes, from the side of each that makes it shortest
// (ADR-0051 §3). It leaves its source outwards and enters its target from outside: straight, in an L or in a Z.
// Boxes that overlap get the straight line from the source's right to the target's left.
import type { Bounds, Point } from "../shared/types";

interface Side {
  dx: number;
  dy: number;
  at: (box: Bounds) => Point;
}

const right: Side = { dx: 1, dy: 0, at: (b) => ({ x: b.x + b.width, y: b.y + b.height / 2 }) };
const left: Side = { dx: -1, dy: 0, at: (b) => ({ x: b.x, y: b.y + b.height / 2 }) };
const bottom: Side = { dx: 0, dy: 1, at: (b) => ({ x: b.x + b.width / 2, y: b.y + b.height }) };
const top: Side = { dx: 0, dy: -1, at: (b) => ({ x: b.x + b.width / 2, y: b.y }) };
const sides = [right, left, bottom, top];

const isHorizontal = (side: Side): boolean => side.dx !== 0;

// Whether going from a to b first moves the way the side faces.
const goes = (side: Side, a: Point, b: Point): boolean =>
  isHorizontal(side) ? Math.sign(b.x - a.x) === side.dx : Math.sign(b.y - a.y) === side.dy;

type Ends = [Point, Point];

const corners = (from: Side, to: Side, [a, b]: Ends): Point[] => {
  if (isHorizontal(from) !== isHorizontal(to)) {
    return [isHorizontal(from) ? { x: b.x, y: a.y } : { x: a.x, y: b.y }];
  }
  if (isHorizontal(from)) {
    const x = (a.x + b.x) / 2;
    return [
      { x, y: a.y },
      { x, y: b.y },
    ];
  }
  const y = (a.y + b.y) / 2;
  return [
    { x: a.x, y },
    { x: b.x, y },
  ];
};

const isInLine = (a: Point, b: Point, c: Point): boolean =>
  (a.x === b.x && b.x === c.x) || (a.y === b.y && b.y === c.y);

// Drops a point in line with its neighbours (or equal to one of them).
const isNeeded = (point: Point, at: number, points: Point[]): boolean => {
  const before = points[at - 1];
  const after = points[at + 1];
  if (!before || !after) return true;
  return !isInLine(before, point, after);
};

const lengthOf = (points: Point[]): number =>
  points.reduce((sum, point, at) => {
    const before = points[at - 1] ?? point;
    return sum + Math.abs(point.x - before.x) + Math.abs(point.y - before.y);
  }, 0);

const candidates = (from: Bounds, to: Bounds): Point[][] =>
  sides.flatMap((out) =>
    sides.flatMap((into) => {
      const a = out.at(from);
      const b = into.at(to);
      const inward = { ...into, dx: -into.dx, dy: -into.dy };
      if (!goes(out, a, b) || !goes(inward, a, b)) return [];
      return [[a, ...corners(out, into, [a, b]), b].filter(isNeeded)];
    }),
  );

const isBetter = (route: Point[], best: Point[]): boolean => {
  const difference = lengthOf(route) - lengthOf(best);
  return difference < 0 || (difference === 0 && route.length < best.length);
};

export const routeFlow = (from: Bounds, to: Bounds): Point[] =>
  candidates(from, to).reduce<Point[] | null>(
    (best, route) => (best && !isBetter(route, best) ? best : route),
    null,
  ) ?? [right.at(from), left.at(to)];
