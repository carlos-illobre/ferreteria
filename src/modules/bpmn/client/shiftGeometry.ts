// Moves points and boxes by a distance (RF-PN-05): what moves with an element keeps its place relative to it.
import type { Bounds, Point } from "../shared/types";

export const shiftPoint = ({ x, y }: Point, by: Point): Point => ({ x: x + by.x, y: y + by.y });

export const shiftBounds = <T extends Bounds | null>(bounds: T, by: Point): T =>
  (bounds && { ...bounds, ...shiftPoint(bounds, by) }) as T;
