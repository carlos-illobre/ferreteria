// RF-PN-05, CU-22 steps 3 and 4: the mouse on the canvas, turned into the rules (pressCanvas, dragPointer,
// releasePointer, runPadAction, canvasCommands). A press keeps the pointer until it is let go, so a drag goes on
// outside the canvas. Double click writes a name; the wheel zooms around the pointer. Refusals go to the host.
import type { BpmnLimits, BpmnRefusal } from "../shared/types";
import type { Accepted } from "./acceptChange";
import { canvasCommands } from "./canvasCommands";
import { canvasState } from "./canvasState";
import { dragPointer } from "./dragPointer";
import { hitTest } from "./hitTest";
import { nameText } from "./nameText";
import type { PadAction } from "./padActions";
import { hitReach, pointerAt, type PointerAt } from "./pointerAt";
import { pressCanvas } from "./pressCanvas";
import { releasePointer } from "./releasePointer";
import { runPadAction } from "./runPadAction";
import type { CanvasStore } from "./useCanvasStore";

interface PointerProps {
  store: CanvasStore;
  isEdit: boolean;
  limits: BpmnLimits;
  onRefusal: ((refusal: BpmnRefusal) => void) | undefined;
}

interface Context extends PointerProps {
  at: (event: { clientX: number; clientY: number }) => PointerAt;
  accept: (accepted: Accepted) => void;
  hold: (event: PointerEvent) => void;
}

const contextOf = (props: PointerProps): Context => {
  const { get, set, svg } = props.store;
  return {
    ...props,
    at: (event) => {
      const box = svg.current?.getBoundingClientRect() ?? { left: 0, top: 0 };
      return pointerAt(get().view, { x: event.clientX - box.left, y: event.clientY - box.top });
    },
    accept: ({ state, refusal }) => {
      set(state);
      if (refusal) props.onRefusal?.(refusal);
    },
    hold: (event) => svg.current?.setPointerCapture(event.pointerId),
  };
};

const dragHandlers = ({ store: { get, set }, at, accept, hold, isEdit, limits }: Context) => ({
  onPointerDown: (event: PointerEvent): void => {
    if (event.button !== 0) return;
    hold(event);
    accept(pressCanvas(get(), { at: at(event), isShift: event.shiftKey, isEdit, limits }));
  },
  onPointerMove: (event: PointerEvent): void => {
    const next = dragPointer(get(), at(event), isEdit);
    if (next !== get()) set(next);
  },
  onPointerUp: (): void => accept(releasePointer(get(), limits)),
  onPointerCancel: (): void => set({ ...get(), drag: null }),
});

const viewHandlers = ({ store: { get, set }, at, isEdit }: Context) => ({
  onDblClick: (event: MouseEvent): void => {
    const state = get();
    const hit = isEdit && hitTest(state.steps.present, at(event).drawing, hitReach / state.view.scale);
    if (hit && nameText(state.steps.present, hit) !== null) set({ ...state, naming: hit, drag: null });
  },
  onWheel: (event: WheelEvent): void => {
    event.preventDefault();
    const factor = canvasCommands.wheelFactor(event.deltaY, event.deltaMode);
    set(canvasCommands.zoom(get(), factor, at(event).screen));
  },
});

const padHandlers = ({ store: { get, set }, at, accept, hold, limits }: Context) => ({
  onPad: (action: PadAction, event: PointerEvent): void => {
    if (action === "connect") hold(event);
    accept(runPadAction(get(), { action, at: at(event).drawing, limits }));
  },
  onLaneHandle: (laneId: string, event: PointerEvent): void => {
    hold(event);
    const state = get();
    const lanes = canvasState.shown(state).participants.flatMap((pool) => pool.lanes);
    const height = lanes.find((lane) => lane.id === laneId)?.height ?? 0;
    set({ ...state, drag: { kind: "resize", laneId, from: at(event).drawing, height, preview: null } });
  },
});

// events: the canvas's own; onPad and onLaneHandle: its buttons'.
export type CanvasPointer = ReturnType<typeof padHandlers> & {
  events: ReturnType<typeof dragHandlers> & ReturnType<typeof viewHandlers>;
};

export const useCanvasPointer = (props: PointerProps): CanvasPointer => {
  const context = contextOf(props);
  return { events: { ...dragHandlers(context), ...viewHandlers(context) }, ...padHandlers(context) };
};
