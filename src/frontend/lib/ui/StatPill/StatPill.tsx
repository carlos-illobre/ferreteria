import type { JSX } from "preact";
import styles from "./StatPill.module.css";

export interface StatPillProps {
  label: string;
  count: number;
  // The colour of the number, for what needs attention.
  tone?: "neutral" | "urgent" | "error" | "success";
  isSelected?: boolean;
  class?: string | undefined;
  onClick: () => void;
}

// A filter that says how many there are (docs/ux/maqueta/kit/kit.css .stat-pill): small, because the
// number is not the task. The screen leaves out the ones that count zero.
export const StatPill = ({
  label,
  count,
  tone = "neutral",
  isSelected,
  class: className = "",
  onClick,
}: StatPillProps): JSX.Element => (
  <button
    type="button"
    class={`${styles.pill} ${styles[tone]} ${className}`}
    aria-pressed={Boolean(isSelected)}
    onClick={onClick}
  >
    {label} <b class={styles.n}>{count}</b>
  </button>
);
