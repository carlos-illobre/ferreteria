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
  isNumeric?: boolean;
  onInput: (value: string) => void;
  onEnter?: () => void;
}

const typed =
  (onInput: (value: string) => void) =>
  (event: Event): void =>
    onInput((event.currentTarget as HTMLInputElement).value);

const Line = (props: InputProps): JSX.Element => (
  <input
    class={`${styles.input} ${props.isNumeric ? styles.numeric : ""}`}
    {...{ id: props.id, placeholder: props.placeholder, value: props.value }}
    aria-label={props.label}
    onInput={typed(props.onInput)}
    onKeyDown={(event) => event.key === "Enter" && props.onEnter?.()}
  />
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
  if (props.affix === undefined) return <Line {...props} />;
  return (
    <div class={styles.group}>
      <span class={styles.affix}>{props.affix}</span>
      <Line {...props} />
    </div>
  );
};
