// RF-PN-18 (ADR-0051 §3): the keys on the canvas. Each key (keyboardMap) does its command (runKeyCommand); the drawing
// glides to the element it reaches, the focus follows it once it is drawn (the canvas itself when there is none), and
// each change is said in the live region (announceChange). When the text box closes on its own key, the focus goes
// back to its element. said: the live region's text; it differs from the last even when the words are the same, so
// a screen reader says them again.
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import type { BpmnLimits, BpmnRefusal } from "../shared/types";
import { announceChange } from "./announceChange";
import { canvasMotion } from "./canvasMotion";
import type { CanvasState } from "./canvasState";
import type { BpmnCanvasTexts } from "./canvasTexts";
import type { Clip } from "./clipboard";
import type { KeyDone } from "./keyDone";
import { type KeyPress, keyboardMap } from "./keyboardMap";
import type { CanvasMotionState } from "./MotionContext";
import { runKeyCommand } from "./runKeyCommand";
import type { CanvasStore } from "./useCanvasStore";
import type { Viewport } from "./viewport";

interface KeysProps {
  store: CanvasStore;
  isEdit: boolean;
  limits: BpmnLimits;
  texts: BpmnCanvasTexts;
  motion: CanvasMotionState;
  view: { current: SVGGElement | null };
  onRefusal: ((refusal: BpmnRefusal) => void) | undefined;
}

export interface CanvasKeys {
  onKeyDown: (event: KeyboardEvent) => void;
  said: string;
}

const idOf = (target: EventTarget | null): string | null =>
  target instanceof Element ? (target.closest("[data-id]")?.getAttribute("data-id") ?? null) : null;

const focusOn = (svg: SVGSVGElement | null, id: string | null): void => {
  const element = id === null ? null : svg?.querySelector<SVGElement>(`[data-id="${CSS.escape(id)}"]`);
  (element ?? svg)?.focus({ preventScroll: true });
};

const isFocusLost = (): boolean =>
  document.activeElement === null || document.activeElement === document.body;

// The focus a key asked for, once its element is drawn; and back to the element whose text box closed.
const useKeyFocus = (store: CanvasStore): { current: string | null | undefined } => {
  const pending = useRef<string | null | undefined>(undefined);
  const naming = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (pending.current !== undefined) focusOn(store.svg.current, pending.current);
    pending.current = undefined;
  });
  const now = store.state.naming;
  useLayoutEffect(() => {
    const was = naming.current;
    naming.current = now;
    if (was !== null && now === null && isFocusLost()) focusOn(store.svg.current, was);
  }, [now]);
  return pending;
};

const useSaid = (): [string, (text: string) => void] => {
  const [said, setSaid] = useState({ text: "", count: 0 });
  const say = (text: string): void => setSaid(({ count }) => ({ text, count: count + 1 }));
  return [said.count % 2 ? `${said.text}\u00a0` : said.text, say];
};

const pressOf = (event: KeyboardEvent): KeyPress => ({
  key: event.key,
  isCtrl: event.ctrlKey || event.metaKey,
  isShift: event.shiftKey,
  isAlt: event.altKey,
});

// The drawing glides to where a key took it.
const glide = ({ view, motion }: KeysProps, from: Viewport, to: Viewport): void => {
  if (view.current && motion.isOn && to !== from) canvasMotion.viewGlide(view.current, from, to);
};

export const useCanvasKeys = (props: KeysProps): CanvasKeys => {
  const { store, isEdit } = props;
  const clip = useRef<Clip | null>(null);
  const pending = useKeyFocus(store);
  const [said, say] = useSaid();
  const apply = (before: CanvasState, keyed: KeyDone): void => {
    glide(props, before.view, keyed.state.view);
    store.set(keyed.state);
    clip.current = keyed.clip;
    if (keyed.refusal) props.onRefusal?.(keyed.refusal);
    if (keyed.said) say(announceChange(props.texts, keyed.said));
    if (keyed.focus !== undefined) pending.current = keyed.focus;
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    const state = store.get();
    const command = keyboardMap(pressOf(event), { isEdit, isNaming: state.naming !== null });
    const focused = idOf(event.target) ?? state.selected[0] ?? null;
    const context = { limits: props.limits, clip: clip.current, focused, screen: store.size, isEdit };
    const keyed = command && runKeyCommand(state, command, context);
    if (!keyed) return;
    event.preventDefault();
    apply(state, keyed);
  };
  return { onKeyDown, said };
};
