// CU-06 CU-07 RF-PR-02 RF-PR-04 RF-PR-05 RF-LP-13
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Notice } from "@modules/ui-kit/client/ui/index";
import styles from "./ProductDetail.module.css";

export interface ManualNoticeProps {
  price: number;
  onBack: () => void;
}

// RF-PR-05: in this sale the product goes at a manual price; it can go back to the calculated one.
export const ManualNotice = ({ price, onBack }: ManualNoticeProps): JSX.Element => (
  <Notice tone="info" icon="pen-line" isInline>
    {"En esta venta va a mano: "}
    <b class={styles.num}>{formatMoney(price)}</b>
    {". "}
    <button type="button" class={styles.link} onClick={onBack}>
      Volver al calculado
    </button>
  </Notice>
);
