import { viewTransition } from "@lib/motion/viewTransition";

// The capture that was tapped grows into the big one, and shrinks back into it on closing (added to
// the mockup's motion, as the product photo of T3).
let thumb: Element | null = null;

const big = (): Element | null => document.querySelector("[data-shot-zoom] figure");
const opener = (): Element | null => (thumb?.isConnected ? thumb : null);

const open = (from: Element, show: () => void): void => {
  thumb = from;
  viewTransition(show, { types: ["shot"], morph: { from: () => from, to: big } });
};

const close = (hide: () => void): void =>
  viewTransition(hide, { types: ["shot"], morph: { from: big, to: opener } });

export const shotMorph = { open, close };
