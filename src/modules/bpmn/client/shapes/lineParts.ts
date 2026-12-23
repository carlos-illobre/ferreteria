// The lines (RF-PN-02, RF-PN-03): a sequence flow is a solid line ending in a filled arrowhead, with its name in its
// label's place or, without one (as rerouting leaves it), just above its middle; an association is a dotted line.
import type { Association, BpmnFlow, Point } from "../../shared/types";
import { centreOf } from "../boxGeometry";
import { flowMiddle } from "../flowMiddle";
import { labelLayout } from "../labelLayout";
import { textMetrics } from "../textMetrics";
import type { SvgPart } from "./svgPart";
import { textParts } from "./textParts";

const { labelLetters, lineHeight } = textMetrics;
const headLength = 11;
const headHalfWidth = 5;
const nameGap = 4;

const pathOf = (points: Point[]): string =>
  points.map(({ x, y }, at) => `${at ? "L" : "M"}${x},${y}`).join(" ");

// A triangle with its tip on the last point, pointing along the last segment.
const arrowHead = (points: Point[]): string => {
  const [a, b] = points.slice(-2) as [Point, Point];
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  // A last segment without length points right.
  const [ux, uy] = length ? [(b.x - a.x) / length, (b.y - a.y) / length] : [1, 0];
  const baseX = b.x - ux * headLength;
  const baseY = b.y - uy * headLength;
  const side = (sign: number): string =>
    `${baseX - uy * headHalfWidth * sign},${baseY + ux * headHalfWidth * sign}`;
  return `M${b.x},${b.y} L${side(1)} L${side(-1)} Z`;
};

const flowName = ({ name, label, waypoints }: BpmnFlow): SvgPart[] => {
  const lines = labelLayout(name, labelLetters);
  if (label) return textParts(lines, { x: centreOf(label).x, y: label.y + lineHeight / 2 });
  const middle = flowMiddle(waypoints);
  return textParts(lines, { x: middle.x, y: middle.y - nameGap - (lines.length - 0.5) * lineHeight });
};

const flow = (line: BpmnFlow): SvgPart[] => [
  { tag: "path", part: "bpmnFlowLine", attrs: { d: pathOf(line.waypoints) } },
  { tag: "path", part: "bpmnArrow", attrs: { d: arrowHead(line.waypoints) } },
  ...flowName(line),
];

const association = ({ waypoints }: Association): SvgPart[] => [
  { tag: "path", part: "bpmnAssociation", attrs: { d: pathOf(waypoints) } },
];

export const lineParts = { flow, association, pathOf };
