import type { ComponentChildren, JSX } from "preact";
import styles from "./CardBody.module.css";

export interface CardBodyProps {
  children: ComponentChildren;
  class?: string | undefined;
}

// The padded content of a Card; its children stack with a 12 px gap.
export const CardBody = ({ children, class: className = "" }: CardBodyProps): JSX.Element => (
  <div class={`${styles.body} ${className}`}>{children}</div>
);
