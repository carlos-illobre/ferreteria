// CU-09
// Tile, name (with its surcharge or note) and what the customer pays with it (RF-PR-11).
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import { Icon, useFlash } from "@modules/ui-kit/client/ui/index";
import type { PaymentMethod } from "@shared/sell/types";
import { useSell } from "../useSell";
import { paymentLook } from "@domain/PaymentPill/paymentLook";
import styles from "./Payment.module.css";

export interface PaymentNameProps {
  method: PaymentMethod;
  // RF-SC-01: not without internet.
  isOff?: boolean | undefined;
}

const Note = ({ method, isOff }: PaymentNameProps): JSX.Element | null => {
  if (isOff) return <span>Necesita internet</span>;
  if (method.surcharge) return <span data-keep>{`Recargo ${formatPercent(method.surcharge)}`}</span>;
  const { note } = paymentLook[method.id];
  return note ? <span>{note}</span> : null;
};

export const PaymentName = ({ method, isOff }: PaymentNameProps): JSX.Element => {
  const look = paymentLook[method.id];
  const total = useSell().totalWith(method).total;
  const name = useFlash<HTMLElement>(method.name);
  const amount = useFlash<HTMLSpanElement>(total);
  return (
    <>
      <span class={`${styles.tile} ${styles[look.tone] ?? ""}`}>
        <Icon name={look.icon} size="s" />
      </span>
      <span class={styles.nm}>
        <b ref={name}>{method.name}</b>
        <Note method={method} isOff={isOff} />
      </span>
      <span ref={amount} class={styles.amt} data-keep>
        {formatMoney(total)}
      </span>
    </>
  );
};
