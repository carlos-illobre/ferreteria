// The standard's shapes of the basic set (RF-PN-02, RF-PN-03; ADR-0051 §3): start event a thin circle, end event a
// thick one, task a rounded box with its name inside, exclusive gateway a diamond with an X, parallel one with a +.
// An event's or a gateway's name goes in its label's place, or centred under the shape when it has none.
import type { BpmnNode, Bounds, NodeKind } from "../../shared/types";
import { centreOf } from "../boxGeometry";
import { clippedLines } from "../clippedLines";
import { labelLayout } from "../labelLayout";
import { textMetrics } from "../textMetrics";
import type { SvgPart } from "./svgPart";
import { textParts } from "./textParts";

const { labelLetters, lineHeight, taskLetters } = textMetrics;
const taskRadius = 10;
const labelGap = 5;

const diamond = ({ x, y, width, height }: Bounds): string => {
  const { x: cx, y: cy } = centreOf({ x, y, width, height });
  return `M${cx},${y} L${x + width},${cy} L${cx},${y + height} L${x},${cy} Z`;
};

// The X (turned) or the + inside a gateway, a third of its size.
const marker = (bounds: Bounds, isCross: boolean): string => {
  const { x, y } = centreOf(bounds);
  const k = bounds.width * (isCross ? 0.17 : 0.24);
  return isCross
    ? `M${x - k},${y - k} L${x + k},${y + k} M${x + k},${y - k} L${x - k},${y + k}`
    : `M${x},${y - k} L${x},${y + k} M${x - k},${y} L${x + k},${y}`;
};

const circle = (bounds: Bounds, part: "bpmnStartEvent" | "bpmnEndEvent"): SvgPart => {
  const { x, y } = centreOf(bounds);
  return { tag: "circle", part, attrs: { cx: x, cy: y, r: bounds.width / 2 } };
};

const body: Record<NodeKind, (bounds: Bounds) => SvgPart[]> = {
  start: (bounds) => [circle(bounds, "bpmnStartEvent")],
  end: (bounds) => [circle(bounds, "bpmnEndEvent")],
  task: (bounds) => [{ tag: "rect", part: "bpmnTask", attrs: { ...bounds, rx: taskRadius } }],
  exclusive: (bounds) => [
    { tag: "path", part: "bpmnGateway", attrs: { d: diamond(bounds) } },
    { tag: "path", part: "bpmnMarker", attrs: { d: marker(bounds, true) } },
  ],
  parallel: (bounds) => [
    { tag: "path", part: "bpmnGateway", attrs: { d: diamond(bounds) } },
    { tag: "path", part: "bpmnMarker", attrs: { d: marker(bounds, false) } },
  ],
};

const taskName = ({ name, bounds }: BpmnNode): SvgPart[] => {
  const max = Math.floor((bounds.height - 8) / lineHeight);
  const lines = clippedLines(labelLayout(name, taskLetters), max, taskLetters);
  const { x, y } = centreOf(bounds);
  return textParts(lines, { x, y: y - ((lines.length - 1) * lineHeight) / 2 });
};

const labelName = ({ name, bounds, label }: BpmnNode): SvgPart[] => {
  const top = label ? label.y : bounds.y + bounds.height + labelGap;
  const x = label ? centreOf(label).x : centreOf(bounds).x;
  return textParts(labelLayout(name, labelLetters), { x, y: top + lineHeight / 2 });
};

export const nodeParts = (node: BpmnNode): SvgPart[] => [
  ...body[node.kind](node.bounds),
  ...(node.kind === "task" ? taskName(node) : labelName(node)),
];
