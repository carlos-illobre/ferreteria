import type { RefObject } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { cancel, drop, follow, lift, type DragHooks, type DragState } from "./dragSession";

type Live = ReturnType<typeof lift>;

interface Session {
  root: HTMLElement;
  hooks: () => DragHooks;
  start: { x: number; y: number; card: HTMLElement } | null;
  live: Live | null;
  swallow: boolean;
}

const handleOf = (e: PointerEvent): HTMLElement | null => {
  const target = e.target as Element;
  if (e.button !== 0 || target.closest("button, a, input, label, select, textarea")) return null;
  return target.closest<HTMLElement>("[data-card]");
};

const down = (s: Session, e: PointerEvent): void => {
  const card = handleOf(e);
  s.start = card && { x: e.clientX, y: e.clientY, card };
};

// Past 6 px the card lifts and follows the pointer.
const move = (s: Session, e: PointerEvent): void => {
  const start = s.start;
  if (!start) return;
  if (!s.live && Math.abs(e.clientX - start.x) + Math.abs(e.clientY - start.y) < 6) return;
  s.live ??= lift(s.hooks(), start.card, start);
  s.swallow = true;
  follow(s.hooks(), s.live, e);
};

const end = (s: Session, then: (hooks: DragHooks, live: Live) => void): void => {
  if (s.live) then(s.hooks(), s.live);
  s.start = null;
  s.live = null;
};

const listen = (s: Session): (() => void) => {
  const on: [EventTarget, string, (e: never) => void, boolean][] = [
    [s.root, "pointerdown", (e: PointerEvent) => down(s, e), false],
    [document, "pointermove", (e: PointerEvent) => move(s, e), false],
    [document, "pointerup", () => (end(s, drop), setTimeout(() => (s.swallow = false))), false],
    [document, "keydown", (e: KeyboardEvent) => e.key === "Escape" && end(s, cancel), false],
    [s.root, "click", (e: MouseEvent) => s.swallow && (e.stopPropagation(), e.preventDefault()), true],
  ];
  on.forEach(([at, type, fn, capture]) => at.addEventListener(type, fn as EventListener, capture));
  return () =>
    on.forEach(([at, type, fn, capture]) => at.removeEventListener(type, fn as EventListener, capture));
};

// Desktop drag and drop with the pointer (docs/ux/maqueta/fb.js «Drag and drop»): Esc cancels; the
// click that ends a drag does not open the card.
export const useBoardDrag = (
  rootRef: RefObject<HTMLElement | null>,
  isOn: boolean,
  hooks: Omit<DragHooks, "root" | "onChange">,
): DragState | null => {
  const [state, setState] = useState<DragState | null>(null);
  const latest = useRef(hooks);
  latest.current = hooks;
  useEffect(() => {
    const root = rootRef.current;
    if (!isOn || !root) return undefined;
    const hooksNow = (): DragHooks => ({ ...latest.current, root, onChange: setState });
    return listen({ root, hooks: hooksNow, start: null, live: null, swallow: false });
  }, [isOn]);
  return state;
};
