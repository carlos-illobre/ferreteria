// ADR-0051 §1: the canvas and the host's model, once the canvas has a size. The first time, the drawing is fitted; a
// model from the host that is neither the last one it gave nor the one on screen opens anew, fitted; the viewer
// stays fitted when the canvas changes size, the editor keeps where the person left it. null: nothing changes. With a
// readable scale, it opens no smaller than that (openView).
import type { BpmnModel } from "../shared/types";
import { type CanvasState, canvasState } from "./canvasState";
import { openView } from "./openView";
import type { ScreenSize } from "./viewport";

interface Sync {
  model: BpmnModel;
  seen: BpmnModel | null;
  size: ScreenSize;
  isEdit: boolean;
  readable?: number | undefined;
}

const isOther = (state: CanvasState, { model, seen }: Sync): boolean =>
  seen !== null && model !== seen && model !== state.steps.present;

export const canvasSync = (state: CanvasState, sync: Sync): CanvasState | null => {
  const { model, seen, size, isEdit, readable } = sync;
  if (!size.width) return null;
  if (isOther(state, sync)) return canvasState.open(model, openView(model, size, readable));
  return !seen || !isEdit ? { ...state, view: openView(state.steps.present, size, readable) } : null;
};
