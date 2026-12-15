import { isMotionReduced } from "../../motion/isMotionReduced";
import { BOARD_EASE, bump, glow, park } from "./boardMotion";
import { boardClass } from "./boardClass";

// Where a flying card ends: on its new card ("land"), shrinking into a count or a pill ("gone"),
// or over the card it merges into ("into").
export interface FlyTarget {
  rect: DOMRect;
  mode: "land" | "gone" | "into";
  // The card that waits hidden until this one lands on it.
  card?: HTMLElement | null | undefined;
  // What jumps when it arrives (a count, a pill, the merged card).
  bumpEl?: Element | null | undefined;
}

const box = (r: DOMRect): Keyframe => ({
  left: `${r.left}px`,
  top: `${r.top}px`,
  width: `${r.width}px`,
  height: `${r.height}px`,
});

const endOf = (from: DOMRect, to: FlyTarget): Keyframe => {
  if (to.mode === "land") return { ...box(to.rect), opacity: 1, transform: "none" };
  if (to.mode === "into") return { ...box(to.rect), opacity: 0, transform: "none" };
  const w = from.width * 0.3;
  const h = from.height * 0.3;
  const r = to.rect;
  const small = new DOMRect(r.left + r.width / 2 - w / 2, r.top + r.height / 2 - h / 2, w, h);
  return { ...box(small), opacity: 0, transform: "scale(0.6)" };
};

// Puts the card on top of everything, fixed where it is seen.
export const floatCard = (node: HTMLElement, at: DOMRect): void => {
  park(node);
  node.removeAttribute("style");
  node.classList.remove(boardClass("ghost"), boardClass("isLifted"), boardClass("isSource"));
  node.classList.add(boardClass("float"));
  Object.assign(node.style, { left: `${at.left}px`, top: `${at.top}px` });
  Object.assign(node.style, { width: `${at.width}px`, height: `${at.height}px` });
  document.body.appendChild(node);
};

const arrive = (node: HTMLElement, to: FlyTarget): void => {
  node.remove();
  if (to.card) to.card.style.visibility = "";
  if (to.mode === "land" && to.card) glow(to.card);
  else bump(to.bumpEl);
};

// The new card stays hidden until the flying one lands on it.
const waitFor = (to: FlyTarget): void => {
  if (to.card && to.mode === "land") to.card.style.visibility = "hidden";
};

// What flies: the card that left its column (or its lifted copy), from where it was seen.
export interface FlySource {
  node: HTMLElement;
  from: DOMRect;
  isLifted: boolean;
}

const framesOf = ({ from, isLifted }: FlySource, to: FlyTarget): Keyframe[] => {
  const tilt = to.rect.left > from.left ? 2.5 : -2.5;
  const start = { ...box(from), opacity: 1, transform: isLifted ? "scale(1.04) rotate(-2deg)" : "none" };
  return [start, { offset: 0.45, transform: `scale(1.05) rotate(${tilt}deg)` }, endOf(from, to)];
};

// A card that changes column flies from where it was to where it lands (docs/ux/maqueta/fb.js fly).
export const flyCard = (source: FlySource, to: FlyTarget): void => {
  const { node } = source;
  if (isMotionReduced() || !to.rect.width) return arrive(node, { ...to, mode: "gone", bumpEl: null });
  floatCard(node, source.from);
  waitFor(to);
  const flight = node.animate(framesOf(source, to), {
    duration: to.mode === "gone" ? 460 : 560,
    easing: BOARD_EASE,
    fill: "forwards",
  });
  flight.onfinish = () => arrive(node, to);
  flight.oncancel = () => arrive(node, to);
};

// A card that left the board (deleted by the screen) shrinks where it was.
export const fadeCard = (node: HTMLElement, from: DOMRect): void => {
  if (isMotionReduced()) return;
  floatCard(node, from);
  const out = node.animate(
    [
      { opacity: 1, transform: "none" },
      { opacity: 0, transform: "scale(0.85)" },
    ],
    {
      duration: 260,
      easing: BOARD_EASE,
      fill: "forwards",
    },
  );
  out.onfinish = () => node.remove();
};
