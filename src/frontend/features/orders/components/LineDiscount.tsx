// CU-12 RF-CO-05
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { chainPercent } from "@shared/orders/chainText";
import { lineChain } from "@shared/orders/orderTotals";
import type { OrderLine } from "@shared/orders/types";
import { lineKey } from "../lineKey";
import { useOrder } from "../useOrder";
import { DiscountBox } from "./DiscountBox";
import styles from "./DiscountBox.module.css";

export interface LineDiscountProps {
  line: OrderLine;
  // In its sheet on the phone.
  isBig?: boolean;
}

// Under it: the single one they are worth, and that they are its own.
const noteOf = (line: OrderLine, orderChain: number[]): string => {
  const chain = lineChain(line, orderChain);
  const parts = [chain.length > 1 && chainPercent(chain), line.discounts && "propio"];
  return parts.filter(Boolean).join(" · ");
};

const tipOf = ({ discounts }: OrderLine): string =>
  discounts ? "Propio de este renglón; vacío, vuelve al del pedido" : "El del pedido; con +5 le sumás otro";

// The order's discounts, or the product's own, which take their place; left empty, the order's again.
export const LineDiscount = ({ line, isBig = false }: LineDiscountProps): JSX.Element => {
  const order = useOrder();
  const orderChain = order.discounts.value;
  const note = noteOf(line, orderChain);
  return (
    <span class={isBig ? styles.lineBig : styles.line}>
      <DiscountBox
        id={lineKey(line)}
        chain={lineChain(line, orderChain)}
        whenEmpty={orderChain}
        label={isBig ? "Descuento de este renglón" : "Descuento"}
        isBig={isBig}
        isOwn={line.discounts !== null}
        isReadOnly={!order.canDiscount.value}
        tip={tipOf(line)}
        onChange={(chain) => order.setLineDiscounts(lineKey(line), chain)}
      />
      {note && <span class={text.quieter}>{note}</span>}
    </span>
  );
};
