// CU-12 RF-CO-01 RF-CO-05 RF-CO-06
import type { JSX } from "preact";
import { GroupHead, Help, Pill, Tile } from "@lib/ui/index";
import { lateLook, statusLook } from "../orderLook";
import { madeText } from "../orderStatusText";
import { useOrder } from "../useOrder";
import { OrderFoot } from "./OrderFoot";
import { OrderTotals } from "./OrderTotals";
import { OrderWhen } from "./OrderWhen";
import { PercentInput } from "./PercentInput";
import text from "./ordersText.module.css";
import styles from "./OrderSide.module.css";

const Head = (): JSX.Element => {
  const order = useOrder();
  const look = order.isLate.value ? lateLook : statusLook(order.order.value.status);
  return (
    <div class={styles.head}>
      <Tile icon="truck" />
      <div class={styles.who}>
        <h2 class={text.section}>{order.order.value.supplier}</h2>
        <div class={text.quieter}>{madeText(order.order.value, order.settings.today)}</div>
      </div>
      {/* Inline, as the mockup's #stPill: it sits on the text's baseline. */}
      <span>
        <Pill tone={look.tone} icon={look.icon}>
          {look.label}
        </Pill>
      </span>
    </div>
  );
};

// RF-CO-05: one % for the order, preloaded with the last one used with the supplier.
const Discount = (): JSX.Element => {
  const order = useOrder();
  const { supplier, discount } = order.order.value;
  return (
    <div class={styles.group}>
      <GroupHead class={styles.label}>
        Descuento del pedido
        <Help title="El descuento" width={340}>
          <p>El porcentaje que {supplier} nos descuenta sobre su lista. Vale para todos los renglones.</p>
          <p>Si un producto tiene otro descuento, cambialo en su renglón: queda marcado.</p>
          <p>
            Este descuento se usa después para calcular el <b>precio de venta</b>.
          </p>
        </Help>
      </GroupHead>
      <div class={styles.discount}>
        <PercentInput
          value={discount}
          label="Descuento del pedido"
          isBig
          isLive
          isDisabled={!order.isDraft.value}
          onChange={order.setDiscount}
        />
        <span class={text.quieter}>{`Precargado del último pedido a ${supplier}`}</span>
      </div>
    </div>
  );
};

// The order's card: who and its state, the discount, the day it arrives, the totals and what comes next.
export const OrderSide = (): JSX.Element => (
  <aside class={styles.side}>
    <Head />
    <div class={styles.body}>
      <Discount />
      <OrderWhen />
      <OrderTotals />
    </div>
    <OrderFoot />
  </aside>
);
