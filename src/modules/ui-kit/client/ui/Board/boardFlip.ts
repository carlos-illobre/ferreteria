// The board's cards glide to their new place once a move is answered.
import type { RefObject } from "preact";
import { pop, shift } from "./boardMotion";
import { cardEl, columnOf, fromRect, isShown, targetFor, type CardSpot } from "./boardPlaces";
import type { BoardMoveResult } from "./boardTypes";
import { fadeCard, flyCard, type FlySource } from "./flyCard";

// A move the screen is deciding: the card (or its lifted copy, when dragged) waits for the answer
// and for the render that shows the new items, whichever comes last.
export interface PendingMove {
  id: string;
  ghost: HTMLElement | null;
  result?: BoardMoveResult;
  // Where the card was before the render that moved it.
  from?: CardSpot | undefined;
  isRendered: boolean;
}

const landingOf = (move: PendingMove): { id: string; mode: "land" | "into" } => {
  const result = move.result;
  if (typeof result !== "object") return { id: move.id, mode: "land" };
  return "into" in result ? { id: result.into, mode: "into" } : { id: result.as, mode: "land" };
};

const sourceOf = (root: HTMLElement, move: PendingMove): FlySource | null => {
  if (move.ghost) return { node: move.ghost, from: move.ghost.getBoundingClientRect(), isLifted: true };
  const from = move.from && fromRect(root, move.from);
  return move.from && from ? { node: move.from.el, from, isLifted: false } : null;
};

// The moved card flies from where it was (or from its lifted copy) to where the screen put it.
export const land = (root: HTMLElement, move: PendingMove): void => {
  const { id, mode } = landingOf(move);
  const card = cardEl(root, id);
  const source = sourceOf(root, move);
  if (card && source) flyCard(source, targetFor(root, card, mode));
  else move.ghost?.remove();
};

const isSame = (now: HTMLElement | null, was: CardSpot | undefined): boolean =>
  now !== null && was !== undefined && columnOf(now) === was.col;

const hide = (card: HTMLElement | null): void => {
  if (card) card.style.visibility = "hidden";
};

// The pending card changed in this render: note where it was and land it once the answer is known.
const notePending = (
  root: HTMLElement,
  before: Map<string, CardSpot>,
  ref: RefObject<PendingMove | null>,
): void => {
  const move = ref.current;
  if (!move) return;
  const now = cardEl(root, move.id);
  const was = before.get(move.id);
  if (isSame(now, was)) return;
  before.delete(move.id);
  move.from = was;
  move.isRendered = true;
  if (move.result === undefined) return hide(now);
  ref.current = null;
  land(root, move);
};

const travel = (root: HTMLElement, was: CardSpot, el: HTMLElement): void => {
  if (!isShown(root, was.col) && !isShown(root, columnOf(el))) return;
  const from = fromRect(root, was);
  if (from) flyCard({ node: was.el, from, isLifted: false }, targetFor(root, el, "land"));
};

const settle = (root: HTMLElement, el: HTMLElement, was: CardSpot | undefined): void => {
  if (!was) pop(el);
  else if (was.col !== columnOf(el)) travel(root, was, el);
  else if (isShown(root, was.col)) shift(el, was.rect);
};

const skipped = (ref: RefObject<PendingMove | null>): Set<string> => {
  const move = ref.current;
  const result = move?.result;
  const ids = new Set(move ? [move.id] : []);
  if (typeof result === "object") ids.add("as" in result ? result.as : "");
  return ids;
};

// After a render with new items: every card goes from where it was to where it is now (FLIP).
export const animateChanges = (
  root: HTMLElement,
  before: Map<string, CardSpot>,
  ref: RefObject<PendingMove | null>,
): void => {
  const skip = skipped(ref);
  notePending(root, before, ref);
  root.querySelectorAll<HTMLElement>("[data-card]").forEach((el) => {
    const id = el.dataset["card"] as string;
    const was = before.get(id);
    before.delete(id);
    if (!skip.has(id)) settle(root, el, was);
  });
  before.forEach((spot) => {
    if (isShown(root, spot.col)) fadeCard(spot.el, spot.rect);
  });
};
