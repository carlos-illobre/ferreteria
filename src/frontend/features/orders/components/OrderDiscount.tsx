// CU-12 RF-CO-05
import type { JSX } from "preact";
import { Button, useViewport } from "@modules/ui-kit/client/ui/index";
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

// What is not understood stays in its box, saying why, before it is over.
const CorrectButton = (): JSX.Element => {
  const { isCorrecting, unread } = useOrder();
  if (!isCorrecting.value)
    return (
      <Button variant="soft" size="sm" icon="pen-line" onClick={() => (isCorrecting.value = true)}>
        Corregir
      </Button>
    );
  return (
    <Button
      variant="soft"
      size="sm"
      icon="check"
      onClick={() => (isCorrecting.value = unread.value.size > 0)}
    >
      Listo
    </Button>
  );
};

// Once sent, they are corrected on purpose: with its button, or on the phone by opening their sheet.
const Correct = (): JSX.Element | null => {
  const { canCorrect, isCorrecting } = useOrder();
  const isPhone = useViewport().isPhone.value;
  if (!canCorrect.value) return null;
  return (
    <>
      {!isPhone && <CorrectButton />}
      {isCorrecting.value && (
        <span class={text.quieter}>
          Cambia el precio sugerido de ahora en más; lo ya vendido queda igual.
        </span>
      )}
    </>
  );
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
        isReadOnly={!order.canDiscount.value}
        onType={(chain) => (order.typedDiscounts.value = chain)}
        onChange={order.setDiscounts}
      />
      <DiscountHint />
      <Correct />
    </div>
  );
};
