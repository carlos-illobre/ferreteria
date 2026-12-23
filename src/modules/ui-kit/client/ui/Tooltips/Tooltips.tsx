// The tooltip of whatever has a data-tip, one for the whole app.
import { signal } from "@preact/signals";
import type { JSX } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import styles from "./Tooltips.module.css";

const anchor = signal<HTMLElement | null>(null);
let timer = 0;

const hide = (): void => {
  clearTimeout(timer);
  anchor.value = null;
};

// The app never shows the browser tooltip: any element with data-tip gets this bubble, unless
// it is inside data-tips="off" (the expanded side menu already shows its names).
document.addEventListener("mouseover", (event) => {
  const tipped = (event.target as Element).closest<HTMLElement>("[data-tip]");
  const el = tipped?.closest('[data-tips="off"]') ? null : tipped;
  if (el === anchor.value) return;
  hide();
  if (el) timer = window.setTimeout(() => (anchor.value = el), 250);
});
document.addEventListener("mousedown", hide, true);

// Below the anchor and inside the window; data-tip-side="right" puts it to the right (collapsed menu).
const place = (el: HTMLElement, tip: HTMLElement): void => {
  const r = el.getBoundingClientRect();
  const isRight = el.dataset["tipSide"] === "right";
  const x = isRight
    ? r.right + 10
    : Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, r.left + r.width / 2 - tip.offsetWidth / 2));
  tip.style.left = `${x}px`;
  tip.style.top = `${isRight ? r.top + r.height / 2 - tip.offsetHeight / 2 : r.bottom + 10}px`;
  tip.style.setProperty("--ax", `${r.left + r.width / 2 - x}px`);
  tip.classList.toggle(styles.right ?? "", isRight);
};

export const Tooltips = (): JSX.Element | null => {
  const ref = useRef<HTMLDivElement>(null);
  const el = anchor.value;
  useLayoutEffect(() => {
    if (el && ref.current) place(el, ref.current);
  }, [el]);
  return el && el.isConnected ? (
    // Not in a capture of the screen (lib/image/captureMarks): it belongs to the pointer, not to the screen.
    <div ref={ref} role="tooltip" class={styles.tip} data-capture="skip">
      {el.dataset["tip"]}
    </div>
  ) : null;
};
