import { isMotionReduced } from "../../motion/isMotionReduced";
import styles from "./BoardTabs.module.css";

interface Span {
  left: number;
  width: number;
}

const toggle = (el: Element, name: string, isOn: boolean): void => {
  const cls = styles[name];
  if (cls) el.classList.toggle(cls, isOn);
};

const between = (a: number, b: number, k: number): number => a + (b - a) * k;

// Under position p: 1.5 is half way from the 2nd tab to the 3rd one.
const spanAt = (tabs: HTMLElement[], p: number): Span | null => {
  const last = tabs.length - 1;
  const i = Math.max(0, Math.min(last, Math.floor(p)));
  const [a, b] = [tabs[i], tabs[Math.min(last, i + 1)]];
  if (!a || !b) return null;
  const k = p - i;
  return { left: between(a.offsetLeft, b.offsetLeft, k), width: between(a.offsetWidth, b.offsetWidth, k) };
};

// The pill scrolls to keep the selection centred and fades the edge that has more.
const scrollStrip = (strip: HTMLElement, at: Span, transition: string): void => {
  const box = strip.parentElement;
  if (!box) return;
  const room = strip.scrollWidth - box.clientWidth;
  const off = Math.max(0, Math.min(room, at.left + at.width / 2 - box.clientWidth / 2));
  Object.assign(strip.style, { transition, transform: `translateX(${-off}px)` });
  toggle(box, "fadeL", off > 2);
  toggle(box, "fadeR", off < room - 2);
};

// No transition for an instant change (a finger dragging, the first paint) or without motion.
export const transitionOf = (isInstant: boolean, transition: string): string =>
  isInstant || isMotionReduced() ? "none" : transition;

// The selection of the phone's pill at position p, also between two tabs while swiping
// (docs/ux/maqueta/fb.js placeInk).
export const placeInk = (strip: HTMLElement | null, p: number, isInstant: boolean): void => {
  if (!strip) return;
  const ink = strip.querySelector<HTMLElement>("[data-ink]");
  const at = spanAt([...strip.querySelectorAll<HTMLElement>("[data-tab]")], p);
  if (!ink || !at) return;
  const transition = transitionOf(isInstant, "");
  Object.assign(ink.style, { transition, width: `${at.width}px`, transform: `translateX(${at.left}px)` });
  scrollStrip(strip, at, transition);
};
