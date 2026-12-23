// RF-PN-18: what a key gives back (runKeyCommand): the canvas after it, the host's refusal, the clip for the next
// paste, what to say (announceChange) and where the focus goes: an element; null, the canvas itself; absent, it stays.
import type { BpmnLimits, BpmnModel, BpmnRefusal } from "../shared/types";
import { acceptChange } from "./acceptChange";
import type { CanvasState } from "./canvasState";
import type { KeyChange } from "./canvasTexts";
import type { Clip } from "./clipboard";
import { keyFocus } from "./keyFocus";
import type { ScreenSize } from "./viewport";

export interface Said {
  change: KeyChange;
  model: BpmnModel;
  id: string | null;
}

export interface KeyDone {
  state: CanvasState;
  refusal: BpmnRefusal | null;
  clip: Clip | null;
  said: Said | null;
  focus?: string | null;
}

export interface KeyContext {
  limits: BpmnLimits;
  clip: Clip | null;
  focused: string | null;
  screen: ScreenSize;
  isEdit: boolean;
}

type Change = Parameters<typeof acceptChange>[1];

const done = (state: CanvasState, context: KeyContext, patch: Partial<KeyDone> = {}): KeyDone => ({
  state,
  refusal: null,
  clip: context.clip,
  said: null,
  ...patch,
});

// A change as one step to undo, checked against the limits; the focus goes to focus, brought into the screen.
const changed = (
  state: CanvasState,
  change: Change,
  { context, said, focus }: { context: KeyContext; said: Said; focus: string | null },
): KeyDone => {
  const accepted = acceptChange(state, change, context.limits);
  if (accepted.refusal) return done(state, context, { refusal: accepted.refusal });
  const next = focus ? keyFocus.on(accepted.state, focus, context) : accepted.state;
  return done(next, context, { said, focus });
};

export const keyDone = { done, changed };
