// Two fields side by side; one under the other on the phone.
import type { ComponentChildren, JSX } from "preact";
import styles from "./FieldRow.module.css";

export interface FieldRowProps {
  children: ComponentChildren;
  class?: string | undefined;
}

export const FieldRow = ({ children, class: className = "" }: FieldRowProps): JSX.Element => (
  <div class={`${styles.row} ${className}`}>{children}</div>
);
