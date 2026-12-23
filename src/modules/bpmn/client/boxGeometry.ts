// Where a point lies against a box (ADR-0051 §2): a node belongs to the lane that holds its centre, edges included.
import type { Bounds, Point } from "../shared/types";

export const centreOf = ({ x, y, width, height }: Bounds): Point => ({ x: x + width / 2, y: y + height / 2 });

export const boxHolds = ({ x, y, width, height }: Bounds, point: Point): boolean =>
  point.x >= x && point.x <= x + width && point.y >= y && point.y <= y + height;
