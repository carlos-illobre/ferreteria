import type { ComponentChildren, JSX, Ref } from "preact";
import styles from "./Hero.module.css";

// Also replaces the heroes written by hand: product PriceHero (size "xl"), catalog ProductPage .hero
// (phone, "xl"), sell PayCard .hero ("md"), domain ProductDetail ProductPriceHero (the price "lg"; the stock
// "sm", align "end").
export interface HeroProps {
  label?: ComponentChildren;
  // Its «?», next to the label.
  help?: ComponentChildren;
  // The big number (a CountUp, an Amount…).
  children: ComponentChildren;
  // A quiet line under the number.
  note?: ComponentChildren;
  // lg: 40 px (38 on the phone); xl: 40 px (44 on the phone); md: 36 px; sm: 28 px (26), .t-number.
  size?: "sm" | "md" | "lg" | "xl";
  align?: "start" | "end";
  // The number's element, for useFlash.
  numberRef?: Ref<HTMLSpanElement> | undefined;
  // What the customer pays stays visible with the privacy mode (data-keep).
  isKept?: boolean;
  class?: string | undefined;
}

const NumberOf = ({ children, size = "lg", numberRef, isKept }: HeroProps): JSX.Element => (
  <span
    ref={numberRef ?? null}
    class={`${styles.number} ${styles[size] ?? ""}`}
    data-keep={isKept ? "" : undefined}
  >
    {children}
  </span>
);

// The big number of a summary (docs/ux/maqueta/kit/kit.css .hero).
export const Hero = (props: HeroProps): JSX.Element => {
  const { label, help, note } = props;
  return (
    <div class={`${styles.hero} ${props.align === "end" ? styles.end : ""} ${props.class ?? ""}`}>
      {label !== undefined && (
        <span class={styles.label}>
          {label}
          {help}
        </span>
      )}
      <NumberOf {...props} />
      {note !== undefined && <span class={styles.note}>{note}</span>}
    </div>
  );
};
