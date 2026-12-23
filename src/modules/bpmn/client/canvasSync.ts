// ADR-0051 §1: the canvas and the host's model, once the canvas has a size. The first time, the drawing is fitted; a
// model from the host that is neither the last one it gave nor the one on screen opens anew, fitted; the viewer
// stays fitted when the canvas changes size, the editor keeps where the person left it. null: nothing changes.
import type { BpmnModel } from "../shared/types";
import { type CanvasState, canvasState } from "./canvasState";
import { type ScreenSize, viewport } from "./viewport";

interface Sync {
  model: BpmnModel;
  seen: BpmnModel | null;
  size: ScreenSize;
  isEdit: boolean;
}

const isOther = (state: CanvasState, { model, seen }: Sync): boolean =>
  seen !== null && model !== seen && model !== state.steps.present;

export const canvasSync = (state: CanvasState, sync: Sync): CanvasState | null => {
  const { model, seen, size, isEdit } = sync;
  if (!size.width) return null;
  if (isOther(state, sync)) return canvasState.open(model, viewport.fit(model, size));
  return !seen || !isEdit ? { ...state, view: viewport.fit(state.steps.present, size) } : null;
};
