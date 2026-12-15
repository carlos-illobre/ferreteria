import type { ComponentChildren, JSX } from "preact";
import styles from "./Hero.module.css";

export interface HeroProps {
  label?: ComponentChildren;
  // Its «?», next to the label.
  help?: ComponentChildren;
  // The big number (a CountUp, an Amount…).
  children: ComponentChildren;
  // A quiet line under the number.
  note?: ComponentChildren;
  class?: string | undefined;
}

// The big number of a summary (docs/ux/maqueta/kit/kit.css .hero).
export const Hero = ({ label, help, children, note, class: className = "" }: HeroProps): JSX.Element => (
  <div class={`${styles.hero} ${className}`}>
    {label !== undefined && (
      <span class={styles.label}>
        {label}
        {help}
      </span>
    )}
    <span class={styles.number}>{children}</span>
    {note !== undefined && <span class={styles.note}>{note}</span>}
  </div>
);
