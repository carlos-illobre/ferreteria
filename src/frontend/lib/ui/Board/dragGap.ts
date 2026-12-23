// The dashed gap a column opens under a dragged card.
import { isMotionReduced } from "@modules/ui-kit/client/motion/isMotionReduced";
import { BOARD_EASE, park } from "./boardMotion";
import { boardClass } from "./boardClass";

const gapOf = (list: Element): HTMLElement | null => list.querySelector(`:scope > .${boardClass("gap")}`);

const showEmpty = (list: Element, isShown: boolean): void => {
  list.querySelector<HTMLElement>("[data-empty]")?.toggleAttribute("hidden", !isShown);
};

// The column under a dragged card opens a dashed gap at its top.
export const openGap = (list: HTMLElement, height: number): void => {
  if (gapOf(list)) return;
  const gap = document.createElement("div");
  gap.className = boardClass("gap");
  gap.setAttribute("aria-hidden", "true");
  showEmpty(list, false);
  list.prepend(gap);
  list.scrollTo({ top: 0, behavior: isMotionReduced() ? "auto" : "smooth" });
  gap.getBoundingClientRect();
  gap.style.height = `${height}px`;
  gap.classList.add(boardClass("isOpen"));
};

export const closeGap = (list: HTMLElement | null | undefined): void => {
  const gap = list && gapOf(list);
  if (!list || !gap) return;
  showEmpty(list, true);
  if (isMotionReduced()) return gap.remove();
  gap.style.height = "0px";
  gap.classList.remove(boardClass("isOpen"));
  setTimeout(() => gap.remove(), 260);
};

export const gapIn = (list: HTMLElement | null | undefined): HTMLElement | null =>
  list ? gapOf(list) : null;

// The lifted card goes back to its place when the move is cancelled or refused.
export const flyBack = (ghost: HTMLElement, card: HTMLElement | null): void => {
  if (!card || isMotionReduced()) return ghost.remove();
  const r = card.getBoundingClientRect();
  const g = ghost.getBoundingClientRect();
  card.style.visibility = "hidden";
  ghost.classList.remove(boardClass("isLifted"));
  park(ghost);
  Object.assign(ghost.style, { left: `${g.left}px`, top: `${g.top}px`, translate: "none" });
  Object.assign(ghost.style, { width: `${r.width}px`, height: `${r.height}px` });
  const back = ghost.animate(
    [{ translate: "0 0" }, { translate: `${r.left - g.left}px ${r.top - g.top}px` }],
    { duration: 320, easing: BOARD_EASE, fill: "forwards" },
  );
  back.onfinish = () => {
    ghost.remove();
    card.style.visibility = "";
  };
};

const translateOf = (el: HTMLElement): [number, number] => {
  const [x, y] = `${el.style.translate} 0 0`.trim().split(/\s+/).map(parseFloat);
  return [x || 0, y || 0];
};

// The dropped card settles into the gap before the screen is asked.
export const dropInto = (ghost: HTMLElement, gap: HTMLElement | null, then: () => void): void => {
  ghost.classList.remove(boardClass("isLifted"));
  if (!gap || isMotionReduced()) return then();
  const [x, y] = translateOf(ghost);
  const to = gap.getBoundingClientRect();
  const at = ghost.getBoundingClientRect();
  const end = `${x + to.left - at.left}px ${y + to.top - at.top}px`;
  ghost.animate([{ translate: `${x}px ${y}px` }, { translate: end }], {
    duration: 200,
    easing: BOARD_EASE,
    fill: "forwards",
  }).onfinish = then;
};
