// RF-PN-16, ADR-0051 §3 («Celular»): the pointer events of a finger, a pen or the mouse, turned into the canvas's
// gestures, the same on the phone and the computer. One pointer down presses the drawing (pressCanvas); once it
// travels past the slop it drags (dragPointer); let go, it releases (releasePointer) and, if it never travelled, it
// was a tap: two taps close in time and place on an element open its name. A second finger drops the drag and
// pinches (pinch); lifting one of the two goes on moving the drawing from where the other is, so it does not jump.
// A third finger is not followed. Times are the events' own: no timers.
import type { BpmnLimits, BpmnRefusal, Point } from "../shared/types";
import type { CanvasState } from "./canvasState";
import { dragPointer } from "./dragPointer";
import { hitTest } from "./hitTest";
import { nameText } from "./nameText";
import { type Pinch, pinch } from "./pinch";
import { dragThreshold, pointerAt, reachAt } from "./pointerAt";
import { pressCanvas } from "./pressCanvas";
import { releasePointer } from "./releasePointer";

interface Tap {
  at: Point;
  time: number;
}

interface Finger {
  id: number;
  at: Point;
}

export interface Gestures {
  fingers: Finger[];
  press: (Tap & { id: number }) | null;
  pinch: Pinch | null;
  lastTap: Tap | null;
  isTouch: boolean;
}

// at: on the screen, relative to the canvas; time: the event's, in milliseconds.
export interface PointerInput {
  id: number;
  at: Point;
  time: number;
  isTouch: boolean;
  isShift: boolean;
}

export interface GestureRules {
  isEdit: boolean;
  limits: BpmnLimits;
}

export interface Gestured {
  canvas: CanvasState;
  gestures: Gestures;
  refusal: BpmnRefusal | null;
}

type Both = Omit<Gestured, "refusal">;

// How far a finger (or the mouse) may wander, on the screen, and still tap.
export const touchSlop = 10;
// Two taps this close in time and place are a double tap.
export const doubleTapTime = 400;
export const doubleTapReach = 24;

const start = (isTouch: boolean): Gestures => ({
  fingers: [],
  press: null,
  pinch: null,
  lastTap: null,
  isTouch,
});

const apart = (one: Point, two: Point): number => Math.hypot(two.x - one.x, two.y - one.y);
const isFollowed = (gestures: Gestures, id: number): boolean =>
  gestures.fingers.some((each) => each.id === id);
const still = (canvas: CanvasState, gestures: Gestures, refusal: BpmnRefusal | null = null): Gestured => ({
  canvas,
  gestures,
  refusal,
});

// A pointer the canvas did not press itself (a button beside the chosen element): followed, never a tap.
const track = (gestures: Gestures, input: PointerInput): Gestures =>
  gestures.fingers.length > 0
    ? gestures
    : { ...gestures, fingers: [{ id: input.id, at: input.at }], press: null, isTouch: input.isTouch };

const down = ({ canvas, gestures }: Both, input: PointerInput, rules: GestureRules): Gestured => {
  const [first, ...more] = gestures.fingers;
  if (more.length > 0) return still(canvas, gestures);
  const next = {
    ...gestures,
    fingers: [...gestures.fingers, { id: input.id, at: input.at }],
    isTouch: input.isTouch,
  };
  if (first)
    return still(
      { ...canvas, drag: null },
      { ...next, press: null, pinch: pinch.start(first.at, input.at, canvas.view) },
    );
  const at = pointerAt(canvas.view, input.at);
  const pressed = pressCanvas(canvas, { at, isShift: input.isShift, isTouch: input.isTouch, ...rules });
  return still(
    pressed.state,
    { ...next, press: { id: input.id, at: input.at, time: input.time } },
    pressed.refusal,
  );
};

const isTapping = ({ press }: Gestures, input: PointerInput): boolean =>
  press?.id === input.id && apart(press.at, input.at) < (input.isTouch ? touchSlop : dragThreshold);

const move = ({ canvas, gestures }: Both, input: PointerInput, isEdit: boolean): Gestured => {
  const fingers = gestures.fingers.map((each) =>
    each.id === input.id ? { id: each.id, at: input.at } : each,
  );
  if (fingers.length > 0 && !isFollowed(gestures, input.id)) return still(canvas, gestures);
  if (gestures.pinch) return still(pinched(canvas, gestures.pinch, fingers), { ...gestures, fingers });
  if (isTapping(gestures, input)) return still(canvas, gestures);
  return still(dragPointer(canvas, pointerAt(canvas.view, input.at), isEdit), {
    ...gestures,
    fingers,
    press: null,
  });
};

// A pinch has its two fingers.
const pinched = (canvas: CanvasState, by: Pinch, fingers: Finger[]): CanvasState => {
  const [one, two] = fingers as [Finger, Finger];
  return { ...canvas, view: pinch.viewOf(by, one.at, two.at) };
};

// A double tap on an element with a name opens it, as a double click does.
const named = (canvas: CanvasState, at: Point, isTouch: boolean): CanvasState => {
  const model = canvas.steps.present;
  const hit = hitTest(model, pointerAt(canvas.view, at).drawing, reachAt(canvas.view.scale, isTouch));
  return hit && nameText(model, hit) !== null ? { ...canvas, naming: hit, drag: null } : canvas;
};

const tapped = ({ canvas, gestures }: Both, tap: Tap, isEdit: boolean): Both => {
  const last = gestures.lastTap;
  const isDouble = last && tap.time - last.time <= doubleTapTime && apart(last.at, tap.at) <= doubleTapReach;
  if (!isDouble) return { canvas, gestures: { ...gestures, lastTap: tap } };
  return {
    canvas: isEdit ? named(canvas, tap.at, gestures.isTouch) : canvas,
    gestures: { ...gestures, lastTap: null },
  };
};

const up = ({ canvas, gestures }: Both, input: PointerInput, rules: GestureRules): Gestured => {
  if (!isFollowed(gestures, input.id)) return still(canvas, gestures);
  const fingers = gestures.fingers.filter((each) => each.id !== input.id);
  if (gestures.pinch) {
    const [other] = fingers as [Finger];
    const drag = { kind: "pan" as const, from: other.at, start: canvas.view };
    return still({ ...canvas, drag }, { ...gestures, fingers, pinch: null });
  }
  const released = releasePointer(canvas, rules.limits);
  const left = { ...gestures, fingers, press: null };
  const { press } = gestures;
  const after = press
    ? tapped({ canvas: released.state, gestures: left }, press, rules.isEdit)
    : { canvas: released.state, gestures: left };
  return still(after.canvas, after.gestures, released.refusal);
};

// The browser took the pointer (a call, a scroll): what it was doing stops, and nothing changes.
const cancel = ({ canvas, gestures }: Both, input: PointerInput): Gestured => {
  const fingers = gestures.fingers.filter((each) => each.id !== input.id);
  return still({ ...canvas, drag: null }, { ...gestures, fingers, press: null, pinch: null });
};

export const gestures = { start, track, down, move, up, cancel };
