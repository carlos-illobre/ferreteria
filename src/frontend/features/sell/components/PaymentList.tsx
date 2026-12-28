// CU-09
// RF-VE-04: the six payment methods, each with how much is charged with it.
import type { JSX } from "preact";
import type { PaymentMethodId } from "@shared/sell/types";
import { useSell } from "../useSell";
import { PaymentName } from "./PaymentName";
import styles from "./Payment.module.css";

export interface PaymentListProps {
  onChoose?: (id: PaymentMethodId) => void;
}

export const PaymentList = ({ onChoose }: PaymentListProps): JSX.Element => {
  const sell = useSell();
  return (
    <div class={styles.pays} role="radiogroup" aria-label="Medio de pago">
      {sell.data.paymentMethods.map((method) => (
        <button
          key={method.id}
          type="button"
          role="radio"
          data-mark
          aria-checked={sell.paymentId.value === method.id}
          class={styles.pm}
          onClick={() => {
            onChoose?.(method.id);
            sell.choosePayment(method.id);
          }}
        >
          <PaymentName method={method} />
          <span class={styles.radio} />
        </button>
      ))}
    </div>
  );
};
