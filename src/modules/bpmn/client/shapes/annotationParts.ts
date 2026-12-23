// A text annotation (RF-PN-03): an open bracket at its left and its text inside, as many lines as its box holds.
import type { Annotation } from "../../shared/types";
import { clippedLines } from "../clippedLines";
import { labelLayout } from "../labelLayout";
import { textMetrics } from "../textMetrics";
import type { SvgPart } from "./svgPart";
import { textParts } from "./textParts";

const { letterWidth, lineHeight } = textMetrics;
const bracket = 15;
const padding = 6;

export const annotationParts = ({ bounds, text }: Annotation): SvgPart[] => {
  const { x, y, width, height } = bounds;
  const letters = Math.max(1, Math.floor((width - 2 * padding) / letterWidth));
  const max = Math.max(1, Math.floor((height - padding) / lineHeight));
  const lines = clippedLines(labelLayout(text, letters), max, letters);
  return [
    {
      tag: "path",
      part: "bpmnNote",
      attrs: { d: `M${x + bracket},${y} L${x},${y} L${x},${y + height} L${x + bracket},${y + height}` },
    },
    ...textParts(lines, { x: x + padding, y: y + padding + lineHeight / 2, anchor: "start" }),
  ];
};
