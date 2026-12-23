// RF-PN-02, RF-PN-03, RF-PN-05, RF-PN-17, CU-22: the BPMN editor and viewer, one SVG (ADR-0051 §1, §3). The host gives
// the model, the mode, its words, its limits and whether motion is on, and hears of each change and of each refusal;
// through ref it undoes, zooms, places, loads and downloads (useCanvasApi). It draws only the canvas, the buttons
// beside the chosen element and the text box: everything around it is the host's. Its look is bpmnEditor.css.
import "./bpmnEditor.css";
import type { JSX, Ref } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import { modelIds } from "../shared/modelIds";
import type { BpmnLimits, BpmnModel, BpmnRefusal } from "../shared/types";
import { canvasMotion } from "./canvasMotion";
import { CanvasMotionContext, type CanvasMotionState } from "./MotionContext";
import { CanvasOverlay } from "./CanvasOverlay";
import { type CanvasState, canvasState } from "./canvasState";
import type { BpmnCanvasTexts } from "./canvasTexts";
import { CanvasTools } from "./CanvasTools";
import { DiagramLayer } from "./DiagramLayer";
import { type BpmnCanvasApi, useCanvasApi } from "./useCanvasApi";
import { useCanvasPointer } from "./useCanvasPointer";
import { useCanvasStore } from "./useCanvasStore";
import { visiblePart } from "./visiblePart";

export interface BpmnCanvasProps {
  model: BpmnModel;
  mode: "view" | "edit";
  texts: BpmnCanvasTexts;
  limits: BpmnLimits;
  motion?: boolean;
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

export const BpmnCanvas = (props: BpmnCanvasProps): JSX.Element => {
  const { mode, texts, limits, onRefusal } = props;
  const isEdit = mode === "edit";
  const store = useCanvasStore({ model: props.model, isEdit, onChange: props.onChange });
  const { state } = store;
  const motion = useMotion(props.motion !== false, state);
  const pointer = useCanvasPointer({ store, isEdit, limits, onRefusal });
  const viewGroup = useCanvasApi({ ref: props.ref, store, limits, motion, onRefusal });
  const model = canvasState.shown(state);
  const seen = visiblePart(model, state.view, store.size);
  const { view } = state;
  const marks = {
    chosen: state.selected,
    hovered: state.drag ? null : state.hovered,
    target: canvasState.targetOf(state),
  };
  return (
    <CanvasMotionContext.Provider value={motion}>
      <svg
        ref={store.svg}
        class={rootClass(state, isEdit, motion.isOn)}
        role="group"
        aria-label={texts.canvas}
        {...pointer.events}
      >
        <g
          ref={viewGroup}
          class="bpmnViewport"
          transform={`translate(${view.x} ${view.y}) scale(${view.scale})`}
        >
          <DiagramLayer model={seen} {...marks} />
          <CanvasOverlay model={model} state={state} />
        </g>
        {isEdit && <CanvasTools model={model} store={store} pointer={pointer} texts={texts} />}
      </svg>
    </CanvasMotionContext.Provider>
  );
};
