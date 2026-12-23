// The middle of a line (ADR-0051 §3): halfway along its middle segment. An association to a sequence flow ends there,
// and a flow's name without a place of its own is drawn there.
import type { Point } from "../shared/types";

export const flowMiddle = (points: Point[]): Point => {
  const at = Math.floor((points.length - 1) / 2);
  const [a, b] = points.slice(at, at + 2) as [Point, Point];
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
};
