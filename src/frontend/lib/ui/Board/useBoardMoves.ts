import type { RefObject } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import { animateChanges, land, type PendingMove } from "./boardFlip";
import { snapshot, type CardSpot } from "./boardPlaces";
import type { BoardMoveResult } from "./boardTypes";

export type BoardMoveHandler<C extends string> = (
  id: string,
  to: C,
  anchor: HTMLElement,
) => BoardMoveResult | Promise<BoardMoveResult>;

// What a drop hands over: the lifted copy, and how to clear the drag or send the copy back.
export interface DragHandOff {
  ghost: HTMLElement;
  onSettle: () => void;
  onRefuse: () => void;
}

export interface BoardMover<C extends string> {
  // From a button (its element anchors what the screen opens) or from a drop.
  start: (id: string, to: C, via: HTMLElement | DragHandOff) => void;
}

// The answer came: land the card if the board already shows the move, or right after its render.
const answer = (root: HTMLElement | null, ref: RefObject<PendingMove | null>, move: PendingMove): void => {
  if (ref.current !== move || !root) return;
  ref.current = null;
  if (move.isRendered) land(root, move);
  else if (move.ghost) land(root, { ...move, result: true });
};

// A drop is answered: the drag clears; a refused card goes back to its place.
const endDrag = (drag: DragHandOff | null, result: BoardMoveResult): void => {
  if (!drag) return;
  drag.onSettle();
  if (result === false) drag.onRefuse();
};

// Every move goes the same way, from a drop, a «Pasar a» button or the menu (docs/ux/maqueta/fb.js
// doMove); every render with new items animates what changed (FLIP).
export const useBoardMoves = <C extends string>(
  rootRef: RefObject<HTMLElement | null>,
  items: unknown,
  onMove: BoardMoveHandler<C>,
): BoardMover<C> => {
  const pending = useRef<PendingMove | null>(null);
  const shown = useRef(items);
  const before = useRef<Map<string, CardSpot> | null>(null);
  if (shown.current !== items && rootRef.current) before.current ??= snapshot(rootRef.current);
  shown.current = items;
  useLayoutEffect(() => {
    const spots = before.current;
    before.current = null;
    if (rootRef.current && spots) animateChanges(rootRef.current, spots, pending);
  }, [items]);
  const settle = (move: PendingMove, drag: DragHandOff | null, result: BoardMoveResult): void => {
    if (pending.current !== move) return;
    move.result = result;
    if (result === false) pending.current = null;
    endDrag(drag, result);
    if (result === false) return;
    if (move.isRendered) answer(rootRef.current, pending, move);
    else requestAnimationFrame(() => answer(rootRef.current, pending, move));
  };
  const start: BoardMover<C>["start"] = (id, to, via) => {
    const drag = via instanceof HTMLElement ? null : via;
    const move: PendingMove = { id, ghost: drag && drag.ghost, isRendered: false };
    pending.current = move;
    const reply = onMove(id, to, drag ? drag.ghost : (via as HTMLElement));
    if (!(reply instanceof Promise)) return settle(move, drag, reply);
    reply.then((r) => settle(move, drag, r)).catch(() => settle(move, drag, false));
  };
  return { start };
};
