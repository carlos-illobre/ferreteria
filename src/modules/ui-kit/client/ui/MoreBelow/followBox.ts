// The working part of MoreBelow, loaded apart from the first screen: puts the hint on the edge of its box, draws it over
// what is there at rest (hintFor) and goes down with a tap on its arrow.
import { isMotionReduced } from "../../motion/isMotionReduced";
import { hintFor } from "./hintFor";
import { sightOf } from "./sightOf";
import { stepFor } from "./stepFor";
import { watchRest } from "./watchRest";

// What gets the cursor or is brought into sight stops above the hint; a low box keeps most of itself.
const ROOM = "min(56px, 20%)";

const join = (hint: HTMLElement, box: HTMLElement, name: string): void => {
  box.style.setProperty("anchor-name", name);
  hint.style.setProperty("position-anchor", name);
  // What is placed over a box inside this one (another «more below») scrolls with it.
  if (getComputedStyle(box).position === "static") box.style.position = "relative";
  box.style.scrollPaddingBottom = ROOM;
};

// On the box's edge, with its corners, and beside its scrollbar.
const draw = (hint: HTMLElement, box: HTMLElement): void => {
  const { borderBottomLeftRadius, borderBottomRightRadius } = getComputedStyle(box);
  hint.style.borderRadius = `0 0 ${borderBottomRightRadius} ${borderBottomLeftRadius}`;
  hint.style.setProperty("--bar", `${box.offsetWidth - box.clientWidth - 2 * box.clientLeft}px`);
  const look = hintFor(sightOf(box));
  hint.toggleAttribute("data-shown", look !== null);
  // Gone, it fades out as it was.
  if (!look) return;
  hint.toggleAttribute("data-plain", look.arrow === null);
  hint.style.setProperty("--fade", `${look.fade}px`);
  hint.style.setProperty("--arrow", `${look.arrow}px`);
};

// Answers how to stop.
export const followBox = (hint: HTMLElement, box: HTMLElement, name: string): (() => void) => {
  const goDown = (): void =>
    box.scrollBy({ top: stepFor(sightOf(box)), behavior: isMotionReduced() ? "auto" : "smooth" });
  join(hint, box, name);
  const stop = watchRest(box, () => draw(hint, box));
  hint.addEventListener("click", goDown);
  return () => {
    stop();
    hint.removeEventListener("click", goDown);
  };
};
