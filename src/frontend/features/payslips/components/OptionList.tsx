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
  label: string;
  options: readonly Option[];
  picked: string | null;
  onPick: (id: string) => void;
}

export const OptionList = ({ label, options, picked, onPick }: OptionListProps): JSX.Element => (
  <div class={styles.actions} role="radiogroup" aria-label={label}>
    {options.map(({ id, name, detail, end }) => (
      <button
        key={id}
        type="button"
        role="radio"
        aria-checked={picked === id}
        class={`${styles.option} ${picked === id ? styles.isPicked : ""}`}
        onClick={() => onPick(id)}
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
