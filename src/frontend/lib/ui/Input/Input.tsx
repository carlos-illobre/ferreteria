import type { ComponentChildren, JSX } from "preact";
import styles from "./Input.module.css";

export interface InputProps {
  value: string;
  id?: string;
  placeholder?: string;
  label?: string;
  // More than one row makes it a multi-line text area.
  rows?: number;
  // Shown inside the field, before the text («$», a search icon).
  affix?: ComponentChildren;
  // Shown inside the field, after the text («%», a unit).
  suffix?: ComponentChildren;
  // The value is not valid: red border and ring.
  isInvalid?: boolean;
  isNumeric?: boolean;
  // The phone's keyboard for it (decimals for quantities).
  inputMode?: "decimal" | "numeric" | undefined;
  maxLength?: number | undefined;
  onInput: (value: string) => void;
  onEnter?: () => void;
}

const typed =
  (onInput: (value: string) => void) =>
  (event: Event): void =>
    onInput((event.currentTarget as HTMLInputElement).value);

// Enter is handled here, so that it does not also press the button the focus goes back to when
// the layer it saved closes.
const entered =
  (onEnter: (() => void) | undefined) =>
  (event: KeyboardEvent): void => {
    if (event.key !== "Enter" || !onEnter) return;
    event.preventDefault();
    onEnter();
  };

const Line = (props: InputProps): JSX.Element => (
  <input
    class={`${styles.input} ${props.isNumeric ? styles.numeric : ""} ${props.isInvalid ? styles.invalid : ""}`}
    {...{ id: props.id, placeholder: props.placeholder, value: props.value }}
    inputMode={props.inputMode}
    maxLength={props.maxLength}
    aria-label={props.label}
    onInput={typed(props.onInput)}
    onKeyDown={entered(props.onEnter)}
  />
);

// The field with its affix or suffix inside one border, which carries the invalid look.
const Group = (props: InputProps): JSX.Element => (
  <div class={`${styles.group} ${props.isInvalid ? styles.invalid : ""}`}>
    {props.affix !== undefined && <span class={styles.affix}>{props.affix}</span>}
    <Line {...props} isInvalid={false} />
    {props.suffix !== undefined && <span class={`${styles.affix} ${styles.end}`}>{props.suffix}</span>}
  </div>
);

export const Input = (props: InputProps): JSX.Element => {
  if ((props.rows ?? 1) > 1) {
    const { id, placeholder, rows, value } = props;
    return (
      <textarea
        class={`${styles.input} ${styles.area}`}
        {...{ id, placeholder, rows, value }}
        onInput={typed(props.onInput)}
      />
    );
  }
  return props.affix === undefined && props.suffix === undefined ? <Line {...props} /> : <Group {...props} />;
};
