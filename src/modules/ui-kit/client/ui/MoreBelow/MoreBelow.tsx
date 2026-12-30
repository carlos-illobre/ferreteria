// docs/ux/lineamientos.md «Scroll»: over the bottom edge of the box right before it, while that box has more below: its
// content fades and a small arrow goes down when tapped, never over something else to press (hintFor). At the end it
// goes. Only for the eye and the pointer: the keyboard and a screen reader already get to everything, so neither finds it.
import type { JSX } from "preact";
import { useId, useLayoutEffect, useRef } from "preact/hooks";
import { Icon } from "../Icon/Icon";
import styles from "./MoreBelow.module.css";

export interface MoreBelowProps {
  // What is behind the content: a card (as usual) or the page itself.
  over?: "card" | "page";
}

export const MoreBelow = ({ over = "card" }: MoreBelowProps): JSX.Element => {
  const hint = useRef<HTMLDivElement>(null);
  const name = `--more-${useId()}`;
  const box = useRef<Element | null>(null);
  const stop = useRef<(() => void) | undefined>(undefined);
  const follow = (now: Element | null): void => {
    if (now === box.current) return;
    stop.current?.();
    stop.current = undefined;
    box.current = now;
    const own = hint.current;
    if (!now || !own) return;
    void import("./followBox").then(({ followBox }) => {
      if (box.current === now) stop.current = followBox(own, now as HTMLElement, name);
    });
  };
  // On every render: the box may be another one.
  useLayoutEffect(() => follow(hint.current?.previousElementSibling ?? null));
  useLayoutEffect(() => () => follow(null), []);
  return (
    <div
      ref={hint}
      class={`${styles.hint} ${over === "page" ? styles.isPage : ""}`}
      aria-hidden="true"
      data-more-below
    >
      {/* The cursor stays where it was. */}
      <span class={styles.arrow} onMouseDown={(event) => event.preventDefault()}>
        <Icon name="chevron-down" size="s" />
      </span>
    </div>
  );
};
