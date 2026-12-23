// What the canvas holds while a diagram is open (ADR-0051 §3): the changes since it opened, where the drawing sits,
// what is chosen, what the pointer is doing, which name is being written and which element is about to be placed.
// A drag shows its model (preview) until it ends; the change is recorded only then.
import type { BpmnModel, NodeKind, Point } from "../shared/types";
import { type EditHistory, editHistory } from "./editHistory";
import type { Viewport } from "./viewport";

export type PlacedKind = NodeKind | "annotation";

export type Drag =
  | { kind: "move"; ids: string[]; from: Point; preview: BpmnModel | null }
  | { kind: "resize"; laneId: string; from: Point; height: number; preview: BpmnModel | null }
  | { kind: "pan"; from: Point; start: Viewport }
  | { kind: "connect"; fromId: string; to: Point; target: string | null };

export interface CanvasState {
  steps: EditHistory;
  view: Viewport;
  selected: string[];
  drag: Drag | null;
  hovered: string | null;
  naming: string | null;
  creating: PlacedKind | null;
  pointer: Point | null;
}

const open = (model: BpmnModel, view: Viewport): CanvasState => ({
  steps: editHistory.start(model),
  view,
  selected: [],
  drag: null,
  hovered: null,
  naming: null,
  creating: null,
  pointer: null,
});

// The model on screen: the one a drag is showing, or the present one.
const shown = ({ steps, drag }: CanvasState): BpmnModel =>
  (drag && "preview" in drag && drag.preview) || steps.present;

// A drag that moves what is drawn (not connecting): shapes then follow the pointer instead of gliding.
const isDragging = ({ drag }: CanvasState): boolean => drag !== null && drag.kind !== "connect";

// The element a new line would reach, to mark it.
const targetOf = ({ drag }: CanvasState): string | null => (drag?.kind === "connect" ? drag.target : null);

// The canvas's class for what the pointer is doing (its cursor).
const markOf = ({ drag, creating }: CanvasState): string | null => {
  if (drag) return `bpmnIs-${drag.kind}`;
  return creating ? "bpmnIsPlacing" : null;
};

export const canvasState = { open, shown, isDragging, targetOf, markOf };
