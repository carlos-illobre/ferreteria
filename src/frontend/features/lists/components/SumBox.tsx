// CU-04
import type { ComponentChildren, JSX } from "preact";
import styles from "./SummarySide.module.css";

export interface SumBoxProps {
  label: string;
  // Its «?», next to the label.
  help?: ComponentChildren;
  children: ComponentChildren;
}

// One count of the summary (docs/ux/maqueta lists.html .sum4 .box).
export const SumBox = ({ label, help, children }: SumBoxProps): JSX.Element => (
  <div class={styles.box}>
    <span class={styles.label}>
      {label}
      {help}
    </span>
    <span class={styles.number}>{children}</span>
  </div>
);
