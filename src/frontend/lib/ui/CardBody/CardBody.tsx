import type { ComponentChildren, JSX } from "preact";
import styles from "./CardBody.module.css";

export interface CardBodyProps {
  children: ComponentChildren;
  // Space between its children: 12 px by default; "none" is plain flow (kit.css .card-body).
  gap?: "none" | "s2" | "s3" | "s4";
  // Inside a Card isFill: takes the rest of the height and scrolls.
  isScroll?: boolean;
  class?: string | undefined;
}

// The padded content of a Card; its children stack with a 12 px gap.
export const CardBody = ({
  children,
  gap = "s3",
  isScroll,
  class: className = "",
}: CardBodyProps): JSX.Element => (
  <div class={`${styles.body} ${styles[gap] ?? ""} ${isScroll ? styles.isScroll : ""} ${className}`}>
    {children}
  </div>
);
