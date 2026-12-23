// RF-PN-05, RF-PN-16, CU-22 steps 3 and 4: the pointer on the canvas, a finger or the mouse alike, turned into the
// gestures (gestures: press, drag, release, tap, double tap, pinch) and the buttons' actions (runPadAction). A press
// keeps its pointer until it is let go, so a drag goes on outside the canvas; a finger's press keeps the browser's
// own mouse events from following it, so the text box a double tap opens stays open. The wheel zooms around the
// pointer. Refusals go to the host. isTouch: the last press was a finger (bigger buttons).
import { useState } from "preact/hooks";
import type { BpmnLimits, BpmnRefusal, Point } from "../shared/types";
import type { Accepted } from "./acceptChange";
import { canvasCommands } from "./canvasCommands";
import { canvasState } from "./canvasState";
import { type Gestured, type Gestures, type PointerInput, gestures } from "./gestures";
import { pointerAt } from "./pointerAt";
import type { PadAction } from "./padActions";
import { runPadAction } from "./runPadAction";
import type { CanvasStore } from "./useCanvasStore";

interface PointerProps {
  store: CanvasStore;
  isEdit: boolean;
  limits: BpmnLimits;
  onRefusal: ((refusal: BpmnRefusal) => void) | undefined;
}

interface Held {
  current: Gestures;
}

type Run = (change: (both: Omit<Gestured, "refusal">) => Gestured) => void;

interface Context extends PointerProps {
  screen: (event: MouseEvent) => Point;
  input: (event: PointerEvent) => PointerInput;
  accept: (accepted: Accepted) => void;
  hold: (event: PointerEvent) => void;
  run: Run;
}

const isCoarse = (): boolean => globalThis.matchMedia?.("(pointer: coarse)").matches ?? false;

const contextOf = (props: PointerProps, held: Held): Context => {
  const { get, set, svg } = props.store;
  const tell = (refusal: BpmnRefusal | null): void => {
    if (refusal) props.onRefusal?.(refusal);
  };
  const screen = (event: MouseEvent): Point => {
    const box = svg.current?.getBoundingClientRect() ?? { left: 0, top: 0 };
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  return {
    ...props,
    screen,
    input: (event) => {
      const isTouch = event.pointerType === "touch";
      return {
        id: event.pointerId,
        at: screen(event),
        time: event.timeStamp,
        isTouch,
        isShift: event.shiftKey,
      };
    },
    accept: ({ state, refusal }) => {
      set(state);
      tell(refusal);
    },
    hold: (event) => svg.current?.setPointerCapture(event.pointerId),
    run: (change) => {
      const done = change({ canvas: get(), gestures: held.current });
      held.current = done.gestures;
      if (done.canvas !== get()) set(done.canvas);
      tell(done.refusal);
    },
  };
};

const dragHandlers = ({ input, hold, run, isEdit, limits }: Context) => ({
  onPointerDown: (event: PointerEvent): void => {
    if (event.button !== 0) return;
    if (event.pointerType === "touch") event.preventDefault();
    hold(event);
    run((both) => gestures.down(both, input(event), { isEdit, limits }));
  },
  onPointerMove: (event: PointerEvent): void => run((both) => gestures.move(both, input(event), isEdit)),
  onPointerUp: (event: PointerEvent): void =>
    run((both) => gestures.up(both, input(event), { isEdit, limits })),
  onPointerCancel: (event: PointerEvent): void => run((both) => gestures.cancel(both, input(event))),
});

const viewHandlers = ({ store: { get, set }, screen }: Context) => ({
  onWheel: (event: WheelEvent): void => {
    event.preventDefault();
    const factor = canvasCommands.wheelFactor(event.deltaY, event.deltaMode);
    set(canvasCommands.zoom(get(), factor, screen(event)));
  },
});

const padHandlers = ({ store: { get, set }, screen, input, accept, hold, limits }: Context, held: Held) => {
  const follow = (event: PointerEvent): void => {
    hold(event);
    held.current = gestures.track(held.current, input(event));
  };
  return {
    onPad: (action: PadAction, event: PointerEvent): void => {
      if (action === "connect") follow(event);
      accept(runPadAction(get(), { action, at: pointerAt(get().view, screen(event)).drawing, limits }));
    },
    onLaneHandle: (laneId: string, event: PointerEvent): void => {
      follow(event);
      const state = get();
      const lanes = canvasState.shown(state).participants.flatMap((pool) => pool.lanes);
      const height = lanes.find((lane) => lane.id === laneId)?.height ?? 0;
      const from = pointerAt(state.view, screen(event)).drawing;
      set({ ...state, drag: { kind: "resize", laneId, from, height, preview: null } });
    },
  };
};

// events: the canvas's own; onPad and onLaneHandle: its buttons'.
export type CanvasPointer = ReturnType<typeof padHandlers> & {
  events: ReturnType<typeof dragHandlers> & ReturnType<typeof viewHandlers>;
  isTouch: boolean;
};

export const useCanvasPointer = (props: PointerProps): CanvasPointer => {
  const [held] = useState(() => ({ current: gestures.start(isCoarse()) }));
  const context = contextOf(props, held);
  return {
    events: { ...dragHandlers(context), ...viewHandlers(context) },
    ...padHandlers(context, held),
    isTouch: held.current.isTouch,
  };
};
