// A form field: its label (with a «?» when it helps), the control and its note.
import type { ComponentChildren, JSX } from "preact";
import styles from "./Field.module.css";

export interface FieldProps {
  // Text, or text with a «?» after it.
  label: ComponentChildren;
  children: ComponentChildren;
  // Pass it when the child is a single control with that id: clicking the label focuses it.
  for?: string;
  // «· opcional» after the label, quieter: domain/CustomerForm/CustomerFormFields.tsx
  // and features/expenses/components/CostForm.tsx (Receipt).
  isOptional?: boolean;
  optionalText?: string;
  // A «?» (<Help>) after the label: the label is then plain text, so a click on it does not open the
  // help. Replaces the hand-made fields of features/customers/components/PayForm.tsx and
  // features/expenses/components/CategoryChips.tsx (isTight: 6 px between the label and its «?»).
  help?: ComponentChildren;
  isTight?: boolean;
}

const Label = (props: FieldProps): JSX.Element => {
  const look = props.isTight ? `${styles.label} ${styles.tight}` : styles.label;
  const text = (
    <>
      {props.label}
      {props.isOptional && <span class={styles.optional}>{props.optionalText ?? "· opcional"}</span>}
      {props.help}
    </>
  );
  if (props.help !== undefined) return <span class={look}>{text}</span>;
  return (
    <label class={look} for={props.for}>
      {text}
    </label>
  );
};

export const Field = (props: FieldProps): JSX.Element => (
  <div class={styles.field}>
    <Label {...props} />
    {props.children}
  </div>
);
