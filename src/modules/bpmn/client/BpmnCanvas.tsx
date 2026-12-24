// RF-PN-02, RF-PN-03, RF-PN-05, RF-PN-17, CU-22: the BPMN editor and viewer, one SVG (ADR-0051 §1, §3). The host gives
// the model, the mode, its words, its limits and whether motion is on, and hears of each change and of each refusal;
// through ref it undoes, zooms, places, loads and downloads (useCanvasApi). The keys and a screen reader use it too
// (RF-PN-18, useCanvasKeys): the canvas takes the focus, each element says its label, and each change made with the
// keys is said in a live region beside the SVG. It draws only the canvas, the buttons beside the chosen element and
// the text box: everything around it is the host's. Its look is bpmnEditor.css.
import "./bpmnEditor.css";
import type { JSX, Ref } from "preact";
import { useLayoutEffect, useMemo, useRef } from "preact/hooks";
import { modelIds } from "../shared/modelIds";
import type { BpmnLimits, BpmnModel, BpmnRefusal } from "../shared/types";
import { canvasMotion } from "./canvasMotion";
import { CanvasMotionContext, type CanvasMotionState } from "./MotionContext";
import { CanvasOverlay } from "./CanvasOverlay";
import { type CanvasState, canvasState } from "./canvasState";
import type { BpmnCanvasTexts } from "./canvasTexts";
import { CanvasTools } from "./CanvasTools";
import { DiagramLayer, type DiagramMarks } from "./DiagramLayer";
import { elementLabels } from "./elementLabels";
import { type BpmnCanvasApi, useCanvasApi } from "./useCanvasApi";
import { useCanvasKeys } from "./useCanvasKeys";
import { useCanvasPointer } from "./useCanvasPointer";
import { useCanvasStore } from "./useCanvasStore";
import { visiblePart } from "./visiblePart";

export interface BpmnCanvasProps {
  model: BpmnModel;
  mode: "view" | "edit";
  texts: BpmnCanvasTexts;
  limits: BpmnLimits;
  motion?: boolean;
  // RF-PN-16: the smallest scale a drawing opens at, so its names can be read (a phone); «Ajustar» still shows it all.
  readableScale?: number;
  onChange?: (model: BpmnModel) => void;
  onRefusal?: (refusal: BpmnRefusal) => void;
  ref?: Ref<BpmnCanvasApi>;
}

const reducedMotion = (): MediaQueryList | undefined =>
  globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");

// After each draw (the shapes' effects run first), the drawing's ids become known.
const useMotion = (isOn: boolean, state: CanvasState): CanvasMotionState => {
  const isDragging = canvasState.isDragging(state);
  const motion = useRef<CanvasMotionState>({ isOn, isOpen: false, isDragging, known: new Set() }).current;
  motion.isOn = canvasMotion.isOn(isOn, reducedMotion());
  motion.isDragging = isDragging;
  useLayoutEffect(() => {
    motion.isOpen = true;
    motion.known = new Set(modelIds(canvasState.shown(state)));
  });
  return motion;
};

// Names smaller than this scale (under 4 px) are not drawn: they cannot be read, and a large drawing moves faster.
const farScale = 0.3;

const rootClass = (state: CanvasState, isEdit: boolean, isMotionOn: boolean): string =>
  [
    "bpmnCanvas",
    isEdit ? "bpmnIsEdit" : "bpmnIsView",
    !isMotionOn && "bpmnNoMotion",
    state.view.scale < farScale && "bpmnIsFar",
    canvasState.markOf(state),
  ]
    .filter(Boolean)
    .join(" ");

const marksOf = (state: CanvasState): DiagramMarks => ({
  chosen: state.selected,
  hovered: state.drag ? null : state.hovered,
  target: canvasState.targetOf(state),
});

export const BpmnCanvas = (props: BpmnCanvasProps): JSX.Element => {
  const { mode, texts, limits, onRefusal, model: host, onChange, readableScale: readable } = props;
  const isEdit = mode === "edit";
  const store = useCanvasStore({ model: host, isEdit, onChange, readable });
  const { state } = store;
  const motion = useMotion(props.motion !== false, state);
  const pointer = useCanvasPointer({ store, isEdit, limits, onRefusal });
  const viewGroup = useCanvasApi({ ref: props.ref, store, limits, motion, onRefusal });
  const keys = useCanvasKeys({ store, isEdit, limits, texts, motion, view: viewGroup, onRefusal });
  const model = canvasState.shown(state);
  const label = useMemo(() => elementLabels(model, texts), [model, texts]);
  const seen = visiblePart(model, state.view, store.size);
  const { view } = state;
  return (
    <CanvasMotionContext.Provider value={motion}>
      <svg
        ref={store.svg}
        class={rootClass(state, isEdit, motion.isOn)}
        role="group"
        aria-label={texts.canvas}
        tabindex={0}
        onKeyDown={keys.onKeyDown}
        {...pointer.events}
      >
        <g
          ref={viewGroup}
          class="bpmnViewport"
          transform={`translate(${view.x} ${view.y}) scale(${view.scale})`}
        >
          <DiagramLayer model={seen} label={label} {...marksOf(state)} />
          <CanvasOverlay model={model} state={state} />
        </g>
        {isEdit && <CanvasTools model={model} store={store} pointer={pointer} texts={texts} />}
      </svg>
      <div class="bpmnSaid" role="status" aria-live="polite">
        {keys.said}
      </div>
    </CanvasMotionContext.Provider>
  );
};
