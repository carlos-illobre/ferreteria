// A text annotation (RF-PN-03): an open bracket at its left and its text inside, as many lines as its box holds. S6
// UI-1: at least ten letters a line and at most 40 lines (an annotation's 1000 letters fit), however its box is
// drawn, so a box one pixel wide and very tall never makes a thousand texts.
import type { Annotation } from "../../shared/types";
import { clippedLines } from "../clippedLines";
import { labelLayout } from "../labelLayout";
import { textMetrics } from "../textMetrics";
import type { SvgPart } from "./svgPart";
import { textParts } from "./textParts";

const { letterWidth, lineHeight } = textMetrics;
const bracket = 15;
const padding = 6;
const lettersMin = 10;
const linesMax = 40;

export const annotationParts = ({ bounds, text }: Annotation): SvgPart[] => {
  const { x, y, width, height } = bounds;
  const letters = Math.max(lettersMin, Math.floor((width - 2 * padding) / letterWidth));
  const max = Math.min(linesMax, Math.max(1, Math.floor((height - padding) / lineHeight)));
  const lines = clippedLines(labelLayout(text, letters, max), max, letters);
  return [
    {
      tag: "path",
      part: "bpmnNote",
      attrs: { d: `M${x + bracket},${y} L${x},${y} L${x},${y + height} L${x + bracket},${y + height}` },
    },
    ...textParts(lines, { x: x + padding, y: y + padding + lineHeight / 2, anchor: "start" }),
  ];
};
