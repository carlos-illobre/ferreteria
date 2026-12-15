import type { ComponentChildren, JSX } from "preact";
import type { PaymentLook } from "./paymentLook";
import styles from "./PaymentPill.module.css";

export interface PaymentPillProps {
  tone: PaymentLook["tone"];
  children: ComponentChildren;
  class?: string;
}

// A payment method as a pill in its fixed color, the same in every palette (RF-PR-11, lineamientos).
export const PaymentPill = ({ tone, children, class: className = "" }: PaymentPillProps): JSX.Element => (
  <span class={`${styles.pill} ${styles[tone]} ${className}`}>{children}</span>
);
