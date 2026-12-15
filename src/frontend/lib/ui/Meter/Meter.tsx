import type { JSX } from "preact";
import styles from "./Meter.module.css";

export interface MeterProps {
  // 0 to 100.
  value: number;
  tone?: "action" | "brand";
  size?: "md" | "lg";
  label?: string;
  class?: string | undefined;
}

// A thin bar filled up to its value (docs/ux/maqueta/kit/kit.css .meter). It grows from the left when
// it appears (fb.css fbGrow) and slides to a new value (the import progress, lists).
export const Meter = ({
  value,
  tone = "action",
  size = "md",
  label,
  class: className = "",
}: MeterProps): JSX.Element => (
  <div
    class={`${styles.meter} ${size === "lg" ? styles.lg : ""} ${className}`}
    role="meter"
    aria-label={label}
    aria-valuenow={value}
    aria-valuemin={0}
    aria-valuemax={100}
  >
    <b class={`${styles.fill} ${styles[tone]}`} style={{ width: `${value}%` }} />
  </div>
);
