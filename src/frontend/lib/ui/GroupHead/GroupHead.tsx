import type { ComponentChildren, JSX } from "preact";
import styles from "./GroupHead.module.css";

export interface GroupHeadProps {
  children: ComponentChildren;
  class?: string | undefined;
}

// The small capitals over a group (docs/ux/maqueta/kit/kit.css .group-head).
export const GroupHead = ({ children, class: className = "" }: GroupHeadProps): JSX.Element => (
  <h3 class={`${styles.head} ${className}`}>{children}</h3>
);
