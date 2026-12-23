// ADR-0051 §1: what the host does through the canvas's ref: undo and redo (and whether it can), zoom around the
// screen's centre and fit, both gliding; place an element at the next press; add a lane; load a file (readBpmn with
// the host's limits: the notices or the refusal come back); and download the drawing as SVG or PNG (RF-PN-10).
import type { Ref } from "preact";
import { useImperativeHandle, useRef } from "preact/hooks";
import type { BpmnLimits, BpmnRead, BpmnRefusal } from "../shared/types";
import { canvasCommands } from "./canvasCommands";
import { canvasMotion } from "./canvasMotion";
import { canvasPng } from "./canvasPng";
import type { CanvasMotionState } from "./MotionContext";
import type { CanvasState, PlacedKind } from "./canvasState";
import { diagramImage } from "./diagramImage";
import { editHistory } from "./editHistory";
import type { CanvasStore } from "./useCanvasStore";

export interface BpmnCanvasApi {
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
  zoom: (factor: number) => void;
  fit: () => void;
  startCreate: (kind: PlacedKind | null) => void;
  addLane: () => void;
  load: (xml: string) => BpmnRead | BpmnRefusal;
  exportSvg: () => string;
  exportPng: () => Promise<Blob>;
}

interface ApiProps {
  ref: Ref<BpmnCanvasApi> | undefined;
  store: CanvasStore;
  limits: BpmnLimits;
  motion: CanvasMotionState;
  onRefusal: ((refusal: BpmnRefusal) => void) | undefined;
}

export const useCanvasApi = ({
  ref,
  store,
  limits,
  motion,
  onRefusal,
}: ApiProps): { current: SVGGElement | null } => {
  const { get, set, size } = store;
  const view = useRef<SVGGElement>(null);
  const glide = (next: CanvasState): void => {
    if (view.current && motion.isOn) canvasMotion.viewGlide(view.current, get().view, next.view);
    set(next);
  };
  useImperativeHandle(ref, () => ({
    undo: () => set(canvasCommands.undo(get())),
    redo: () => set(canvasCommands.redo(get())),
    canUndo: () => editHistory.canUndo(get().steps),
    canRedo: () => editHistory.canRedo(get().steps),
    zoom: (factor) => glide(canvasCommands.zoom(get(), factor, { x: size.width / 2, y: size.height / 2 })),
    fit: () => glide(canvasCommands.fit(get(), size)),
    startCreate: (kind) => set(canvasCommands.startCreate(get(), kind)),
    addLane: () => {
      const { state, refusal } = canvasCommands.addLane(get(), limits);
      set(state);
      if (refusal) onRefusal?.(refusal);
    },
    load: (xml) => {
      const { state, read } = canvasCommands.load(get(), xml, { limits, screen: size });
      set(state);
      return read;
    },
    exportSvg: () => diagramImage(get().steps.present).svg,
    exportPng: () => canvasPng(get().steps.present),
  }));
  return view;
};
