import type { ComponentChildren, JSX } from "preact";
import styles from "./Field.module.css";

export interface FieldProps {
  // Text, or text with a «· opcional» or a «?» after it.
  label: ComponentChildren;
  children: ComponentChildren;
  // Pass it when the child is a single control with that id: clicking the label focuses it.
  for?: string;
}

export const Field = ({ label, children, for: htmlFor }: FieldProps): JSX.Element => (
  <div class={styles.field}>
    <label class={styles.label} for={htmlFor}>
      {label}
    </label>
    {children}
  </div>
);
