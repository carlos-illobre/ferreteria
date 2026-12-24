// ADR-0051 §1, §3: the canvas's state, read at once by the pointer handlers (they come faster than a render) and
// drawn on change. A model from the host that is not the one on screen opens anew, fitted; each step on screen goes
// back to the host (onChange). The size of the canvas follows it with a ResizeObserver; the first size fits the
// drawing, and the viewer stays fitted.
import type { BpmnModel } from "../shared/types";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { type CanvasState, canvasState } from "./canvasState";
import { canvasSync } from "./canvasSync";
import type { ScreenSize } from "./viewport";

export interface CanvasStore {
  state: CanvasState;
  get: () => CanvasState;
  set: (next: CanvasState) => void;
  size: ScreenSize;
  svg: { current: SVGSVGElement | null };
}

interface StoreProps {
  model: BpmnModel;
  isEdit: boolean;
  onChange: ((model: BpmnModel) => void) | undefined;
  readable: number | undefined;
}

const useSize = (svg: { current: SVGSVGElement | null }): ScreenSize => {
  const [size, setSize] = useState<ScreenSize>({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const element = svg.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const box = entry?.contentRect;
      if (box) setSize({ width: box.width, height: box.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return size;
};

export const useCanvasStore = ({ model, isEdit, onChange, readable }: StoreProps): CanvasStore => {
  const svg = useRef<SVGSVGElement>(null);
  const size = useSize(svg);
  const [state, setState] = useState(() => canvasState.open(model, { x: 0, y: 0, scale: 1 }));
  const current = useRef(state);
  const set = (next: CanvasState): void => {
    current.current = next;
    setState(next);
  };
  const seen = useRef<BpmnModel | null>(null);
  useLayoutEffect(() => {
    const next = canvasSync(current.current, { model, seen: seen.current, size, isEdit, readable });
    if (size.width) seen.current = model;
    if (next) set(next);
  }, [model, size.width, size.height]);
  useEffect(() => {
    if (state.steps.present !== model) onChange?.(state.steps.present);
  }, [state.steps.present]);
  return { state, get: () => current.current, set, size, svg };
};
