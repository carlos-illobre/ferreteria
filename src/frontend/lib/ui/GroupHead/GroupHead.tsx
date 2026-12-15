import type { ComponentChildren, JSX } from "preact";
import styles from "./GroupHead.module.css";

// Also replaces sell sellText .groupHead and product card .groupHead (as "span", isFlush) and the
// margin: 0 overrides (expenses ByCategory .flush, customers DebtSide .head).
export interface GroupHeadProps {
  children: ComponentChildren;
  as?: "h3" | "span" | "div";
  // Without the 6 px under it (in a grid that already spaces it).
  isFlush?: boolean;
  class?: string | undefined;
}

// The small capitals over a group (docs/ux/maqueta/kit/kit.css .group-head).
export const GroupHead = ({
  children,
  as: Tag = "h3",
  isFlush,
  class: className = "",
}: GroupHeadProps): JSX.Element => (
  <Tag class={`${styles.head} ${isFlush ? styles.isFlush : ""} ${className}`}>{children}</Tag>
);
