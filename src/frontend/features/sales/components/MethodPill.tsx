// CU-10
// A payment method in its fixed color.
import type { JSX } from "preact";
import { PaymentPill } from "@domain/PaymentPill/PaymentPill";
import { paymentLook } from "@domain/PaymentPill/paymentLook";
import type { PaymentMethodId } from "@shared/sell/types";
import styles from "./MethodPill.module.css";

export const MethodPill = ({ method }: { method: PaymentMethodId }): JSX.Element => (
  <PaymentPill tone={paymentLook[method].tone} class={styles.pay ?? ""}>
    {paymentLook[method].name}
  </PaymentPill>
);
