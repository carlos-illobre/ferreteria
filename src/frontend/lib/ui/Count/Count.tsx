import type { JSX } from "preact";
import styles from "./Count.module.css";

export interface CountProps {
  value: number;
  // Filled with the action colour, for what is waiting to be done.
  isStrong?: boolean;
  class?: string | undefined;
}

// A small round number beside a title (docs/ux/maqueta/kit/kit.css .count).
export const Count = ({ value, isStrong, class: className = "" }: CountProps): JSX.Element => (
  <span class={`${styles.count} ${isStrong ? styles.strong : ""} ${className}`}>{value}</span>
);
