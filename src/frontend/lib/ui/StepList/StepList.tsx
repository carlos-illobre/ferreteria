import type { ComponentChildren, JSX } from "preact";
import styles from "./StepList.module.css";

export interface StepListProps {
  children: ComponentChildren;
  class?: string | undefined;
}

// A calculation read top to bottom: each step is a dot on a line, with its amount on the right
// (docs/ux/maqueta/fb.css .fb-formula). The steps are StepRow.
export const StepList = ({ children, class: className = "" }: StepListProps): JSX.Element => (
  <div class={`${styles.list} ${className}`}>{children}</div>
);
