import type { ComponentChildren, JSX } from "preact";
import { isMotionReduced } from "../../motion/isMotionReduced";
import styles from "./Disclosure.module.css";

export interface DisclosureProps {
  summary: ComponentChildren;
  children: ComponentChildren;
  // A short value at the right of the summary: what is inside, at a glance.
  value?: ComponentChildren;
  isOpen?: boolean;
  // Across the bottom of a card, from edge to edge, with a rule over it.
  isInCard?: boolean;
  class?: string | undefined;
  onToggle?: (isOpen: boolean) => void;
}

// Opened by a tap, it scrolls so that what opened is seen (docs/ux/lineamientos.md; fb.js «details»).
const showOpened = (event: MouseEvent): void => {
  const details = (event.currentTarget as HTMLElement).parentElement as HTMLDetailsElement;
  setTimeout(() => {
    if (details.open)
      details.scrollIntoView({ block: "nearest", behavior: isMotionReduced() ? "auto" : "smooth" });
  }, 60);
};

// What complements the task stays folded under its summary (docs/ux/maqueta/kit/kit.css .disclosure).
export const Disclosure = ({
  summary,
  children,
  value,
  isOpen,
  isInCard,
  class: className = "",
  onToggle,
}: DisclosureProps): JSX.Element => (
  <details
    class={`${styles.disclosure} ${isInCard ? styles.inCard : ""} ${className}`}
    open={isOpen}
    onToggle={(event) => onToggle?.((event.currentTarget as HTMLDetailsElement).open)}
  >
    <summary class={styles.summary} onClick={showOpened}>
      {summary}
      {value !== undefined && <span class={styles.value}>{value}</span>}
    </summary>
    <div class={styles.body}>{children}</div>
  </details>
);
