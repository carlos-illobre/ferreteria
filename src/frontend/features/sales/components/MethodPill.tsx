import type { JSX } from "preact";
import { PaymentPill } from "@domain/PaymentPill/PaymentPill";
import { paymentLook } from "@domain/PaymentPill/paymentLook";
import type { PaymentMethodId } from "@shared/sell/types";
import { methodNames } from "../methodNames";
import styles from "./MethodPill.module.css";

// A payment method in its fixed color (sales.html payPill).
export const MethodPill = ({ method }: { method: PaymentMethodId }): JSX.Element => (
  <PaymentPill tone={paymentLook[method].tone} class={styles.pay ?? ""}>
    {methodNames[method]}
  </PaymentPill>
);
