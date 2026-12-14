import type { JSX } from "preact";
import styles from "./MarkupPicker.module.css";

export interface MarkupPickerProps {
  markups: number[];
  value: number | null;
  onChange: (markup: number) => void;
}

// The markup options in a row of equal buttons (RF-PR-02; docs/ux/maqueta/fb.css .fb-pct).
export const MarkupPicker = ({ markups, value, onChange }: MarkupPickerProps): JSX.Element => (
  <div class={styles.grid} role="radiogroup" aria-label="Porcentaje">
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
