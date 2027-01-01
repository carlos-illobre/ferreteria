// CU-12 RF-CO-05
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { isSameChain } from "@shared/orders/discountChain";
import { useOrder } from "../useOrder";
import { DiscountBox } from "./DiscountBox";
import styles from "./OrderSide.module.css";

// A new order starts with the last one's: they are to be looked at.
export const DiscountHint = (): JSX.Element | null => {
  const { isDraft, discounts, lastDiscounts } = useOrder();
  const chain = discounts.value;
  if (!isDraft.value || !chain.length || !isSameChain(chain, lastDiscounts)) return null;
  return <span class={text.quieter}>El del último pedido: revisalo</span>;
};

// The order's discounts: one box for all of them.
export const OrderDiscount = (): JSX.Element => {
  const order = useOrder();
  return (
    <div class={styles.discount}>
      <DiscountBox
        id="order"
        chain={order.order.value.discounts}
        label="Descuento del pedido"
        isBig
        isReadOnly={!order.isDraft.value}
        onType={(chain) => (order.typedDiscounts.value = chain)}
        onChange={order.setDiscounts}
      />
      <DiscountHint />
    </div>
  );
};
