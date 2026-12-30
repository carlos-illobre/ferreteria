// docs/ux/lineamientos.md «Scroll»: over the bottom edge of the box right before it, while that box has more below: its
// content fades and a small arrow goes down when tapped. At the end it goes. Only for the eye and the pointer: the
// keyboard and a screen reader already get to everything, so neither finds it.
import type { JSX } from "preact";
import { useId, useLayoutEffect, useRef } from "preact/hooks";
import { isMotionReduced } from "../../motion/isMotionReduced";
import { Icon } from "../Icon/Icon";
import styles from "./MoreBelow.module.css";
import { watchEnd } from "./watchEnd";

export interface MoreBelowProps {
  // What is behind the content: a card (as usual) or the page itself.
  over?: "card" | "page";
}

// How much of the box a tap goes down: what was at the bottom is still in sight.
const STEP = 0.8;

const boxOf = (hint: HTMLElement): HTMLElement | null => hint.previousElementSibling as HTMLElement | null;

// On the box's edge, with its corners, and beside its scrollbar.
const place = (hint: HTMLElement, box: HTMLElement, name: string): void => {
  const { borderBottomLeftRadius, borderBottomRightRadius } = getComputedStyle(box);
  box.style.setProperty("anchor-name", name);
  // What is placed over a box inside this one (another «more below») scrolls with it.
  if (getComputedStyle(box).position === "static") box.style.position = "relative";
  hint.style.setProperty("position-anchor", name);
  hint.style.borderRadius = `0 0 ${borderBottomRightRadius} ${borderBottomLeftRadius}`;
  hint.style.setProperty("--bar", `${box.offsetWidth - box.clientWidth - 2 * box.clientLeft}px`);
};

const goDown = (hint: HTMLElement | null): void => {
  const box = hint && boxOf(hint);
  box?.scrollBy({ top: box.clientHeight * STEP, behavior: isMotionReduced() ? "auto" : "smooth" });
};

export const MoreBelow = ({ over = "card" }: MoreBelowProps): JSX.Element => {
  const hint = useRef<HTMLDivElement>(null);
  const name = `--more-${useId()}`;
  const box = useRef<HTMLElement | null>(null);
  const stop = useRef<(() => void) | undefined>(undefined);
  // On every render: the box may be another one.
  useLayoutEffect(() => {
    const own = hint.current as HTMLDivElement;
    const now = boxOf(own);
    if (!now || now === box.current) return;
    stop.current?.();
    box.current = now;
    place(own, now, name);
    stop.current = watchEnd(now, (hasMore) => {
      place(own, now, name);
      own.classList.toggle(styles.isShown ?? "", hasMore);
    });
  });
  useLayoutEffect(() => () => stop.current?.(), []);
  return (
    <div
      ref={hint}
      class={`${styles.hint} ${over === "page" ? styles.isPage : ""}`}
      aria-hidden="true"
      data-more-below
    >
      {/* The cursor stays where it was. */}
      <span
        class={styles.arrow}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => goDown(hint.current)}
      >
        <Icon name="chevron-down" size="s" />
      </span>
    </div>
  );
};
