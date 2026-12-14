import type { JSX } from "preact";
import styles from "./Input.module.css";

export interface InputProps {
  value: string;
  id?: string;
  placeholder?: string;
  // More than one row makes it a multi-line text area.
  rows?: number;
  onInput: (value: string) => void;
}

export const Input = ({ value, id, placeholder, rows = 1, onInput }: InputProps): JSX.Element => {
  const onTyped = (event: Event): void => onInput((event.currentTarget as HTMLInputElement).value);
  return rows > 1 ? (
    <textarea
      class={`${styles.input} ${styles.area}`}
      {...{ id, placeholder, rows, value }}
      onInput={onTyped}
    />
  ) : (
    <input class={styles.input} {...{ id, placeholder, value }} onInput={onTyped} />
  );
};
