// CU-26: a few answers with what each one means, one picked (RF-RS-56, RF-RS-57).
import type { ComponentChildren, JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "../Payslips.module.css";

export interface Option {
  id: string;
  name: string;
  detail: string;
  end?: ComponentChildren;
}

export interface OptionListProps {
  // So its form finds it.
  id?: string;
  label: string;
  options: readonly Option[];
  picked: string | null;
  onPick: (id: string) => void;
}

export const OptionList = ({ id, label, options, picked, onPick }: OptionListProps): JSX.Element => (
  <div class={styles.actions} role="radiogroup" id={id} aria-label={label}>
    {options.map(({ id: value, name, detail, end }) => (
      <button
        key={value}
        type="button"
        role="radio"
        aria-checked={picked === value}
        class={`${styles.option} ${picked === value ? styles.isPicked : ""}`}
        onClick={() => onPick(value)}
      >
        <span class={styles.bar}>
          <span class={`${text.row} ${styles.grow}`}>{name}</span>
          {end}
        </span>
        <span class={text.quiet}>{detail}</span>
      </button>
    ))}
  </div>
);
