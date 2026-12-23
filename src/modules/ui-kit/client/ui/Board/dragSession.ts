// A card being dragged across the board's columns.
import { boardClass } from "./boardClass";
import { columnOf } from "./boardPlaces";
import { closeGap, dropInto, flyBack, gapIn, openGap } from "./dragGap";
import type { DragHandOff } from "./useBoardMoves";

// The columns while a card is dragged: where it comes from, where it may go and the one under it.
export interface DragState {
  src: string;
  targets: string[];
  over: string | null;
}

export interface DragHooks {
  root: HTMLElement;
  targetsOf: (id: string) => string[];
  onChange: (state: DragState | null) => void;
  onDrop: (id: string, to: string, handOff: DragHandOff) => void;
}

interface Live extends DragState {
  id: string;
  card: HTMLElement;
  ghost: HTMLElement;
  x: number;
  y: number;
}

const listOf = (root: HTMLElement, col: string | null): HTMLElement | null =>
  col ? root.querySelector(`[data-list="${CSS.escape(col)}"]`) : null;

const isOver = (r: DOMRect, e: PointerEvent): boolean =>
  e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top - 40 && e.clientY <= r.bottom + 40;

const overColumn = (root: HTMLElement, e: PointerEvent, targets: string[]): string | null => {
  const cols = [...root.querySelectorAll<HTMLElement>("section[data-col]")];
  const hit = cols.find((c) => isOver(c.getBoundingClientRect(), e))?.dataset["col"] ?? null;
  return hit && targets.includes(hit) ? hit : null;
};

// The card lifts: a copy follows the pointer while the card stays as a dashed place holder.
export const lift = (hooks: DragHooks, card: HTMLElement, at: { x: number; y: number }): Live => {
  const r = card.getBoundingClientRect();
  const ghost = card.cloneNode(true) as HTMLElement;
  ghost.removeAttribute("tabindex");
  ghost.removeAttribute("data-card");
  ghost.classList.add(boardClass("ghost"));
  Object.assign(ghost.style, { left: `${r.left}px`, top: `${r.top}px` });
  Object.assign(ghost.style, { width: `${r.width}px`, height: `${r.height}px` });
  document.body.appendChild(ghost);
  ghost.getBoundingClientRect();
  ghost.classList.add(boardClass("isLifted"));
  card.classList.add(boardClass("isSource"));
  document.body.classList.add(boardClass("grabbing"));
  getSelection()?.removeAllRanges();
  const id = card.dataset["card"] as string;
  const live = { id, card, ghost, ...at, src: columnOf(card), targets: hooks.targetsOf(id), over: null };
  hooks.onChange({ src: live.src, targets: live.targets, over: null });
  return live;
};

export const follow = (hooks: DragHooks, live: Live, e: PointerEvent): void => {
  live.ghost.style.translate = `${e.clientX - live.x}px ${e.clientY - live.y}px`;
  const over = overColumn(hooks.root, e, live.targets);
  if (over === live.over) return;
  closeGap(listOf(hooks.root, live.over));
  const list = listOf(hooks.root, over);
  if (list && list.offsetHeight) openGap(list, live.card.offsetHeight);
  live.over = over;
  hooks.onChange({ src: live.src, targets: live.targets, over });
};

const clear = (hooks: DragHooks, live: Live): void => {
  hooks.root.querySelectorAll<HTMLElement>("[data-list]").forEach((list) => closeGap(list));
  live.card.classList.remove(boardClass("isSource"));
  document.body.classList.remove(boardClass("grabbing"));
  hooks.onChange(null);
};

export const cancel = (hooks: DragHooks, live: Live): void => {
  clear(hooks, live);
  flyBack(live.ghost, live.card);
};

// Dropped on a column that takes it: it settles into the gap, then the screen decides.
export const drop = (hooks: DragHooks, live: Live): void => {
  const to = live.over;
  if (!to) return cancel(hooks, live);
  const handOff: DragHandOff = {
    ghost: live.ghost,
    onSettle: () => clear(hooks, live),
    onRefuse: () => flyBack(live.ghost, hooks.root.querySelector(`[data-card="${CSS.escape(live.id)}"]`)),
  };
  dropInto(live.ghost, gapIn(listOf(hooks.root, to)), () => hooks.onDrop(live.id, to, handOff));
};
