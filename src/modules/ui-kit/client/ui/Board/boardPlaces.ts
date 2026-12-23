// Where the cards, columns, pills and counts of a mounted board are.
import type { FlyTarget } from "./flyCard";

// Where things are on a mounted board: cards by data-card, columns by data-col (data-shown when on
// screen: all on the desktop, the current one on the phone), phone pills by data-tab, counts by data-count.
export interface CardSpot {
  el: HTMLElement;
  rect: DOMRect;
  col: string;
}

const q = (root: ParentNode, selector: string): HTMLElement | null => root.querySelector(selector);

export const cardEl = (root: ParentNode, id: string): HTMLElement | null =>
  q(root, `[data-card="${CSS.escape(id)}"]`);

export const columnOf = (el: Element): string => el.closest<HTMLElement>("[data-col]")?.dataset["col"] ?? "";

const columnEl = (root: ParentNode, col: string): HTMLElement | null =>
  q(root, `section[data-col="${CSS.escape(col)}"]`);

export const isShown = (root: ParentNode, col: string): boolean =>
  columnEl(root, col)?.hasAttribute("data-shown") ?? false;

// The phone's pill of a column, or the column's own count on the desktop.
const badgeOf = (root: ParentNode, col: string): HTMLElement | null =>
  q(root, `[data-tab="${CSS.escape(col)}"]`) ?? q(columnEl(root, col) ?? root, "[data-count]");

export const snapshot = (root: ParentNode): Map<string, CardSpot> => {
  const spots = new Map<string, CardSpot>();
  root.querySelectorAll<HTMLElement>("[data-card]").forEach((el) => {
    spots.set(el.dataset["card"] as string, { el, rect: el.getBoundingClientRect(), col: columnOf(el) });
  });
  return spots;
};

// Where a card seen in a column that is off screen comes from: its pill.
export const fromRect = (root: ParentNode, spot: CardSpot): DOMRect | null => {
  if (isShown(root, spot.col)) return spot.rect;
  return badgeOf(root, spot.col)?.getBoundingClientRect() ?? null;
};

const intoBadge = (root: ParentNode, card: HTMLElement, rect: DOMRect): FlyTarget => {
  const badge = badgeOf(root, columnOf(card));
  if (!badge) return { rect, mode: "gone", card };
  const count = badge.querySelector("[data-count]") ?? badge;
  return { rect: badge.getBoundingClientRect(), mode: "gone", card, bumpEl: count };
};

// Where a card flies: onto its card, or into the count of a folded column or the pill of a hidden one.
export const targetFor = (root: ParentNode, card: HTMLElement, mode: "land" | "into"): FlyTarget => {
  const rect = card.getBoundingClientRect();
  if (!isShown(root, columnOf(card)) || !rect.width) return intoBadge(root, card, rect);
  return { rect, mode, card, bumpEl: mode === "into" ? card : null };
};
