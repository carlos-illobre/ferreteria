// Whether a place holds a node's centre, edges included (ADR-0051 §2): a node belongs to the lane that holds it.
import type { BpmnNode, Bounds } from "./types";

export const holdsCentre = ({ x, y, width, height }: Bounds, { bounds }: BpmnNode): boolean => {
  const cx = bounds.x + bounds.width / 2;
  const cy = bounds.y + bounds.height / 2;
  return cx >= x && cx <= x + width && cy >= y && cy <= y + height;
};
