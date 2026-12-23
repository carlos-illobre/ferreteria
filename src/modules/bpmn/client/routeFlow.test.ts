// RF-PN-04, ADR-0051 §3: a sequence flow runs at right angles, from the sides that make it shortest, leaving its
// source outwards and entering its target from outside.
import { describe, expect, it } from "vitest";
import type { Bounds, Point } from "../shared/types";
import { routeFlow } from "./routeFlow";

const box = (x: number, y: number): Bounds => ({ x, y, width: 100, height: 80 });
const from = box(0, 0);

const isOrthogonal = (points: Point[]): boolean =>
  points.every((point, at) => {
    const next = points[at + 1];
    return !next || point.x === next.x || point.y === next.y;
  });

const isBetween = (value: number, from: number, length: number): boolean =>
  value >= from && value <= from + length;

const onBorder = ({ x, y, width, height }: Bounds, point: Point): boolean =>
  ([x, x + width].includes(point.x) && isBetween(point.y, y, height)) ||
  ([y, y + height].includes(point.y) && isBetween(point.x, x, width));

const around = [-400, -150, 0, 150, 400]
  .flatMap((x) => [-300, -100, 0, 100, 300].map((y) => box(x, y)))
  .filter(({ x, y }) => x !== 0 || y !== 0);

describe("routeFlow (RF-PN-04)", () => {
  it.each([
    {
      where: "to the right, same row",
      to: box(300, 0),
      route: [
        { x: 100, y: 40 },
        { x: 300, y: 40 },
      ],
    },
    {
      where: "to the left, same row",
      to: box(-300, 0),
      route: [
        { x: 0, y: 40 },
        { x: -200, y: 40 },
      ],
    },
    {
      where: "right below",
      to: box(0, 200),
      route: [
        { x: 50, y: 80 },
        { x: 50, y: 200 },
      ],
    },
    {
      where: "right above",
      to: box(0, -200),
      route: [
        { x: 50, y: 0 },
        { x: 50, y: -120 },
      ],
    },
    {
      where: "down and to the right, in a Z",
      to: box(300, 200),
      route: [
        { x: 100, y: 40 },
        { x: 200, y: 40 },
        { x: 200, y: 240 },
        { x: 300, y: 240 },
      ],
    },
    {
      where: "far below and a little to the right, in a Z from the bottom",
      to: box(10, 400),
      route: [
        { x: 50, y: 80 },
        { x: 50, y: 240 },
        { x: 60, y: 240 },
        { x: 60, y: 400 },
      ],
    },
    {
      where: "below and to the right of a small shape, in an L to the top",
      to: { x: 150, y: 100, width: 50, height: 50 },
      route: [
        { x: 100, y: 40 },
        { x: 175, y: 40 },
        { x: 175, y: 100 },
      ],
    },
  ])("goes $where by the shortest sides", ({ to, route }) => {
    expect(routeFlow(from, to)).toEqual(route);
  });

  it("keeps every segment straight and touches both shapes, wherever the target is", () => {
    for (const to of around) {
      const route = routeFlow(from, to);
      expect(isOrthogonal(route)).toBe(true);
      expect(onBorder(from, route[0] as Point)).toBe(true);
      expect(onBorder(to, route.at(-1) as Point)).toBe(true);
    }
  });

  it("joins two shapes on top of each other from the right of one to the left of the other", () => {
    expect(routeFlow(from, box(20, 10))).toEqual([
      { x: 100, y: 40 },
      { x: 20, y: 50 },
    ]);
  });
});
