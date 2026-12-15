import type { ComponentChildren, JSX } from "preact";
import styles from "./Stat.module.css";

export interface StatsProps {
  // Stat elements.
  children: ComponentChildren;
  // As many columns of at least 160 px as fit; a screen that wants fixed columns (4 on the desktop,
  // 2 on the phone) sets grid-template-columns with its own class, as the mockup screens do.
  class?: string | undefined;
}

// The summary cards of a screen, side by side; they come in one after the other (fb.css .fb-anim).
export const Stats = ({ children, class: className = "" }: StatsProps): JSX.Element => (
  <div class={`${styles.stats} ${className}`}>{children}</div>
);
