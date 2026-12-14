import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { Icon } from "@lib/ui/index";
import type { PaymentMethod } from "@shared/sell/types";
import { useSell } from "../useSell";
import { paymentLook } from "./paymentLook";
import styles from "./Payment.module.css";

export interface PaymentNameProps {
  method: PaymentMethod;
}

// Tile, name (with its surcharge or note) and what the customer pays with it (RF-PR-11).
export const PaymentName = ({ method }: PaymentNameProps): JSX.Element => {
  const look = paymentLook[method.id];
  const total = useSell().totalWith(method).total;
  return (
    <>
      <span class={`${styles.tile} ${styles[look.tone] ?? ""}`}>
        <Icon name={look.icon} size="s" />
      </span>
      <span class={styles.nm}>
        <b>{method.name}</b>
        {method.surcharge ? (
          <span data-keep>{`Recargo ${method.surcharge} %`}</span>
        ) : (
          look.note && <span>{look.note}</span>
        )}
      </span>
      <span class={styles.amt} data-keep>
        {formatMoney(total)}
      </span>
    </>
  );
};
