// The size of each shape the editor adds (ADR-0051 §3, RF-PN-02): the standard's task 100 × 80, event ⌀ 36 and
// gateway 50 × 50, and an annotation 100 × 40.
import type { NodeKind } from "../shared/types";

export interface ShapeSize {
  width: number;
  height: number;
}

export const shapeSizes: Record<NodeKind | "annotation", ShapeSize> = {
  start: { width: 36, height: 36 },
  end: { width: 36, height: 36 },
  task: { width: 100, height: 80 },
  exclusive: { width: 50, height: 50 },
  parallel: { width: 50, height: 50 },
  annotation: { width: 100, height: 40 },
};
