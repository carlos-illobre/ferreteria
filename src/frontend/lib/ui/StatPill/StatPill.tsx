import type { JSX } from "preact";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./StatPill.module.css";

export interface StatPillProps {
  label: string;
  count: number;
  icon?: IconName;
  // The colour of the number, for what needs attention.
  tone?: "neutral" | "urgent" | "error" | "success";
  isSelected?: boolean;
  // One option of a ChipGroup: a radio (role and aria-checked) instead of a pressed button.
  isRadio?: boolean;
  class?: string | undefined;
  onClick: () => void;
}

// A filter that says how many there are (docs/ux/maqueta/kit/kit.css .stat-pill): small, because the
// number is not the task. The screen leaves out the ones that count zero.
export const StatPill = ({
  label,
  count,
  icon,
  tone = "neutral",
  isSelected,
  isRadio,
  class: className = "",
  onClick,
}: StatPillProps): JSX.Element => (
  <button
    type="button"
    class={`${styles.pill} ${styles[tone]} ${className}`}
    {...(isRadio
      ? { role: "radio", "aria-checked": Boolean(isSelected) }
      : { "aria-pressed": Boolean(isSelected) })}
    onClick={onClick}
  >
    {icon && <Icon name={icon} size="s" />}
    {label} <b class={styles.n}>{count}</b>
  </button>
);
