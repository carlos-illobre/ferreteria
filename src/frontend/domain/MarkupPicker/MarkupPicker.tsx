// The markup options in a row of equal buttons (RF-PR-02).
import type { JSX } from "preact";
import styles from "./MarkupPicker.module.css";

export interface MarkupPickerProps {
  markups: number[];
  value: number | null;
  onChange: (markup: number) => void;
  // RF-TE-41: with the price missing, the arrows' mark starts here (the window of a sale's line).
  isStart?: boolean | undefined;
}

export const MarkupPicker = ({ markups, value, onChange, isStart }: MarkupPickerProps): JSX.Element => (
  <div
    class={styles.grid}
    role="radiogroup"
    aria-label="Porcentaje"
    data-mark-start={isStart && value === null ? "" : undefined}
  >
    {markups.map((markup) => (
      <button
        key={markup}
        type="button"
        role="radio"
        aria-checked={markup === value}
        class={styles.option}
        onClick={() => onChange(markup)}
      >
        {`${markup}%`}
      </button>
    ))}
  </div>
);
