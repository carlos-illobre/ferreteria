import type { ComponentChildren, JSX } from "preact";
import styles from "./Check.module.css";

export interface CheckProps {
  children: ComponentChildren;
  isChecked: boolean;
  class?: string | undefined;
  onChange: (isChecked: boolean) => void;
}

// A box to tick, with its label (docs/ux/maqueta/kit/kit.css .check).
export const Check = ({ children, isChecked, class: className = "", onChange }: CheckProps): JSX.Element => (
  <label class={`${styles.check} ${className}`}>
    <input
      type="checkbox"
      checked={isChecked}
      onChange={(event) => onChange((event.currentTarget as HTMLInputElement).checked)}
    />{" "}
    {children}
  </label>
);
