// The tooltip of whatever has a data-tip, one for the whole app.
import { signal } from "@preact/signals";
import type { JSX } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import styles from "./Tooltips.module.css";
import { tipSpot } from "./tipSpot";

const anchor = signal<HTMLElement | null>(null);
let timer = 0;
// Told by a finger or the keyboard: the pointer, which a finger leaves anywhere, does not take it away.
let isPinned = false;
let pressedAt = "";
const spotOf = ({ clientX, clientY }: MouseEvent): string => `${clientX} ${clientY}`;

const hide = (): void => {
  clearTimeout(timer);
  isPinned = false;
  anchor.value = null;
};

const tippedAt = (target: Element): HTMLElement | null => {
  const tipped = target.closest<HTMLElement>("[data-tip]");
  return tipped?.closest('[data-tips="off"]') ? null : tipped;
};

// The app never shows the browser tooltip: any element with data-tip gets this bubble, unless
// it is inside data-tips="off" (the expanded side menu already shows its names).
document.addEventListener("mouseover", (event) => {
  // The pointer did not move: what it pressed changed under it (a button that goes off once it saved).
  if (spotOf(event) === pressedAt) return;
  const el = tippedAt(event.target as Element);
  if (isPinned || el === anchor.value) return;
  hide();
  if (el) timer = window.setTimeout(() => (anchor.value = el), 250);
});
document.addEventListener(
  "mousedown",
  (event) => {
    pressedAt = spotOf(event);
    hide();
  },
  true,
);
// RF-GE-14: a button that is off says why at once when it is tapped, with a finger or the keyboard too.
const sayWhy = (event: MouseEvent): void => {
  const off = (event.target as Element).closest<HTMLElement>('[aria-disabled="true"][data-tip]');
  if (!off) return;
  hide();
  anchor.value = off;
  isPinned = (event as PointerEvent).pointerType !== "mouse";
};
// Before the button hears it: one that goes off with what it does has nothing to say yet.
document.addEventListener("click", sayWhy, true);

// What it said may no longer be next to it.
for (const event of ["scroll", "focusout"]) document.addEventListener(event, hide, true);

const isOff = (el: Element): boolean => el.getAttribute("aria-disabled") === "true";

// data-tip-side="right" puts it to the right (collapsed menu).
const place = (el: HTMLElement, tip: HTMLElement): void => {
  const of = el.getBoundingClientRect();
  const { left, top, side } = tipSpot({
    of,
    tip: { width: tip.offsetWidth, height: tip.offsetHeight },
    page: { width: innerWidth, height: innerHeight },
    isRight: el.dataset["tipSide"] === "right",
  });
  Object.assign(tip.style, { left: `${left}px`, top: `${top}px` });
  tip.style.setProperty("--ax", `${of.left + of.width / 2 - left}px`);
  tip.dataset["side"] = side;
};

export const Tooltips = (): JSX.Element | null => {
  const ref = useRef<HTMLDivElement>(null);
  const el = anchor.value;
  useLayoutEffect(() => {
    if (el && ref.current) place(el, ref.current);
  }, [el]);
  return el && el.isConnected ? (
    // Not in a capture of the screen (lib/image/captureMarks): it belongs to the pointer, not to the screen.
    <div
      ref={ref}
      role="tooltip"
      class={`${styles.tip} ${isOff(el) ? styles.isWhy : ""}`}
      data-capture="skip"
    >
      {el.dataset["tip"]}
    </div>
  ) : null;
};
