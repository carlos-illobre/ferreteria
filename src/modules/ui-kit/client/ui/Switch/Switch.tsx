// An on/off switch with its label.
import type { JSX } from "preact";
import styles from "./Switch.module.css";

export interface SwitchProps {
  isOn: boolean;
  label: string;
  onChange: (isOn: boolean) => void;
}

export const Switch = ({ isOn, label, onChange }: SwitchProps): JSX.Element => (
  <button
    type="button"
    role="switch"
    class={styles.switch}
    aria-checked={isOn}
    aria-label={label}
    onClick={() => onChange(!isOn)}
  />
);
