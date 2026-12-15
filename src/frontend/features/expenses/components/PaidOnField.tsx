// CU-15 RF-RE-03
import type { JSX } from "preact";
import { useRef } from "preact/hooks";
import { Icon } from "@lib/ui/index";
import { longDate } from "../longDate";
import styles from "./PaidOnField.module.css";

export interface PaidOnFieldProps {
  id: string;
  // ISO dates.
  value: string;
  max: string;
  onChange: (value: string) => void;
}

// The day of the payment, shown as the mockup's date fields («Vie 11/12/2026», fb.js FB.dateText).
// Until the calendar of Pedidos (T7, a domain piece) is in, it opens the browser's date picker.
export const PaidOnField = ({ id, value, max, onChange }: PaidOnFieldProps): JSX.Element => {
  const picker = useRef<HTMLInputElement>(null);
  const open = (): void => {
    const input = picker.current;
    if (!input) return;
    if (typeof input.showPicker === "function") input.showPicker();
    else input.focus();
  };
  return (
    <span class={styles.wrap}>
      <button type="button" id={id} class={styles.field} onClick={open}>
        {longDate(value)}
      </button>
      <Icon name="calendar" size="s" class={styles.icon} />
      <input
        ref={picker}
        type="date"
        class={styles.picker}
        value={value}
        max={max}
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const picked = (event.currentTarget as HTMLInputElement).value;
          if (picked) onChange(picked);
        }}
      />
    </span>
  );
};
