// Lines of a name as text parts (RF-PN-02): each line centred on x (or starting at x), the first one's middle at y,
// one line height apart. rotate: degrees around (x, y), for the names of participants and lanes.
import { textMetrics } from "../textMetrics";
import type { SvgPart } from "./svgPart";

interface TextPlace {
  x: number;
  y: number;
  anchor?: "middle" | "start";
  rotate?: number;
}

export const textParts = (lines: string[], { x, y, anchor = "middle", rotate }: TextPlace): SvgPart[] =>
  lines.map((text, at) => ({
    tag: "text",
    part: "bpmnName",
    attrs: {
      x,
      y: y + at * textMetrics.lineHeight,
      "text-anchor": anchor,
      "dominant-baseline": "central",
      ...(rotate === undefined ? {} : { transform: `rotate(${rotate} ${x} ${y})` }),
    },
    text,
  }));
