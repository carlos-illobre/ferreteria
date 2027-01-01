// CU-12 RF-CO-05
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { useOrder } from "../useOrder";
import styles from "./OrderTotals.module.css";

export interface OrderTotalsProps {
  class?: string | undefined;
}

// List, discounts, the net without VAT and, smaller, with the VAT of each product. All but the last without it: of a list that
// includes it, the first says so.
export const OrderTotals = ({ class: className = "" }: OrderTotalsProps): JSX.Element => {
  const { order, totals: computed } = useOrder();
  const totals = computed.value;
  return (
    <div class={`${styles.totals} ${className}`}>
      <div class={`${styles.line} ${text.quiet}`}>
        <span>{order.value.lines.some((line) => line.listIncludesVat) ? "Lista, sin su IVA" : "Lista"}</span>
        <span class={text.num}>{formatMoney(totals.list)}</span>
      </div>
      <div class={`${styles.line} ${text.quiet}`}>
        <span>Descuentos</span>
        <span class={text.num}>{`− ${formatMoney(totals.discounts)}`}</span>
      </div>
      <div class={styles.line}>
        <span class={text.row}>Total sin IVA</span>
        <span class={`${text.row} ${text.num}`}>{formatMoney(totals.net)}</span>
      </div>
      <div class={`${styles.line} ${text.quieter}`}>
        <span>{`${countText(totals.lines, "renglón", { many: "renglones" })} · con IVA`}</span>
        <span class={text.num}>{formatMoney(totals.withVat)}</span>
      </div>
    </div>
  );
};
